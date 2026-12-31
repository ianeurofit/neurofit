import { coverage } from '../../shared/utils/coverage'
import { answerSourceFor } from '../../shared/utils/access'
import { redactForLLM } from '../../shared/utils/privacy'
import type { AssessmentStatus, Locale } from '../../shared/types/assessment'
import { answerError } from './answers'
import { restoreState, serializeState } from './llm/conversationState'
import { processTurn } from './llm/processTurn'
import { buildSystemPrompt, selectNextTopics } from './llm/prompt'
import { LlmError } from './llm/types'
import type { LlmClient, LlmMessage } from './llm/types'
import type { ToolContext, ToolRepo } from './llm/tools/types'

// HU015: what `POST /api/assessments/:id/conversation/messages` does, apart from reading and
// writing Supabase and building the provider's client (the endpoint gives those as `deps`).

export const MESSAGE_MAX = 2000
/** Previous messages sent to the model; what was answered is already out of the prompt. */
const HISTORY = 30

export interface ThreadMessage { role: 'user' | 'assistant', content: string }

export interface ConversationDeps {
  /** The assessment, only if the caller may see it (RLS); null otherwise. */
  loadAssessment: (id: string) => Promise<{ status: AssessmentStatus } | null>
  /** The conversation of the assessment, created the first time. */
  openThread: (assessmentId: string) => Promise<{ id: string, state: unknown, messages: ThreadMessage[] }>
  addMessage: (conversationId: string, role: ThreadMessage['role'], content: string) => Promise<string>
  saveState: (conversationId: string, state: unknown) => Promise<void>
  /** Marks the assessment as answered by conversation. */
  startConversation: (assessmentId: string) => Promise<void>
  repo: (assessmentId: string) => ToolRepo
  client: () => Promise<LlmClient>
}

export interface SendInput {
  assessmentId: string
  userId: string
  role: 'user' | 'evaluator'
  body: unknown
}

const FALLBACK: Record<Locale, string> = { es: 'Gracias, lo tengo en cuenta. ¿Me cuentas un poco más?', en: 'Thank you, noted. Can you tell me a bit more?' }

/** The required questions resolved, out of those there are: the discreet progress (HU018). */
export async function progressOf(repo: ToolRepo) {
  const questions = await repo.questions()
  const sections = coverage(questions.map(question => ({ ...question, sectionId: question.code.split('_')[0]! })), await repo.answers())
  const total = sections.reduce((sum, section) => sum + section.total, 0)
  return total ? Math.round(sections.reduce((sum, section) => sum + section.resolved, 0) / total * 100) : 0
}

export async function sendMessage(deps: ConversationDeps, input: SendInput) {
  const body = (input.body && typeof input.body === 'object' ? input.body : {}) as { message?: unknown, locale?: unknown }
  const text = typeof body.message === 'string' ? body.message.trim() : ''
  if (!text || text.length > MESSAGE_MAX) answerError(422, 'invalid_message')
  const locale: Locale = body.locale === 'en' ? 'en' : 'es'

  const assessment = await deps.loadAssessment(input.assessmentId)
  if (!assessment) answerError(404, 'assessment_not_found')
  if (assessment.status === 'completed') answerError(409, 'assessment_closed')
  if (assessment.status === 'abandoned') answerError(409, 'assessment_abandoned')

  await deps.startConversation(input.assessmentId)
  const thread = await deps.openThread(input.assessmentId)
  const messageId = await deps.addMessage(thread.id, 'user', text)

  const repo = deps.repo(input.assessmentId)
  const ctx: ToolContext = {
    assessmentId: input.assessmentId,
    messageId,
    answeredBy: input.userId,
    source: answerSourceFor(input.role, 'conversation'),
    state: restoreState(thread.state),
    repo,
  }

  const questions = await repo.questions()
  const answers = await repo.answers()
  const byCode = new Map(questions.map(question => [question.code, question]))
  const topics = selectNextTopics(questions, ctx.state.lastCodes).map((code) => {
    const question = byCode.get(code)!
    return { code, type: question.type, options: question.options, dependsOn: question.dependsOn, conversational_hint: question.hint ?? null }
  })

  const history: LlmMessage[] = [
    { role: 'system', content: buildSystemPrompt(topics, locale, answers) },
    ...thread.messages.slice(-HISTORY).map(message => ({ role: message.role, content: message.role === 'user' ? redactForLLM(message.content) : message.content })),
  ]

  // HU019: without an assistant the turn still runs, so the help lines are not lost.
  const client = await deps.client().catch((error: unknown): LlmClient => ({
    stream() {
      throw error
    },
  }))

  const turn = await processTurn({ text, locale, history }, { client, ctx }).catch((error: unknown) => {
    if (error instanceof LlmError) answerError(503, error.code)
    throw error
  })

  const reply = turn.text || FALLBACK[locale]
  await deps.addMessage(thread.id, 'assistant', reply)
  await deps.saveState(thread.id, serializeState(ctx.state))

  return {
    reply,
    crisis: turn.crisis,
    awaitingConfirmation: ctx.state.awaitingConfirmation === true,
    percent: await progressOf(repo),
    status: (await repo.assessment()).status,
  }
}
