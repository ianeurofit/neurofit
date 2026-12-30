import { newConversationState } from '../../server/utils/llm/conversationState'
import type { SafetyEvent, ToolContext, ToolEvent, ToolQuestion, StoredAnswer } from '../../server/utils/llm/tools/types'
import type { AnswerInsert } from '../../server/utils/answers'
import type { AssessmentStatus } from '../../shared/types/assessment'

const frequency = [1, 2, 3, 4, 5, 6].map(n => ({ value: String(n), score: n, isExclusive: false }))

/** A question of frequency (six options, "F5" style). */
export const question = (code: string, extra: Partial<ToolQuestion> = {}): ToolQuestion => ({
  id: `id-${code}`,
  code,
  type: 'single_choice',
  config: {},
  options: frequency,
  required: true,
  allows_decline: false,
  dependsOn: null,
  ...extra,
})

/** A context over an in-memory repository, with what was written in plain view. */
export function toolContext(options: { questions?: ToolQuestion[], answers?: StoredAnswer[], status?: AssessmentStatus, confirmed?: boolean } = {}) {
  const questions = options.questions ?? [question('SLP_001'), question('SLP_003')]
  const answers = [...(options.answers ?? [])]
  const written: AnswerInsert[] = []
  const events: ToolEvent[] = []
  const safety: SafetyEvent[] = []
  let finished = 0

  const ctx: ToolContext = {
    assessmentId: 'a1',
    messageId: 'm1',
    answeredBy: 'patient-1',
    state: newConversationState(),
    confirmed: options.confirmed,
    repo: {
      assessment: async () => ({ status: options.status ?? 'in_progress' }),
      questions: async () => questions,
      answers: async () => answers,
      async upsertAnswer(row) {
        written.push(row)
        const code = questions.find(item => item.id === row.question_id)!.code
        const stored = { questionCode: code, value: (row.value as { v: string } | null)?.v ?? null, state: row.state!, needsConfirmation: row.needs_confirmation! }
        const at = answers.findIndex(item => item.questionCode === code)
        if (at < 0) answers.push(stored)
        else answers[at] = stored
      },
      async flagAnswer(questionId) {
        const code = questions.find(item => item.id === questionId)!.code
        answers.find(item => item.questionCode === code)!.needsConfirmation = true
      },
      async addEvent(event) {
        events.push(event)
      },
      async addSafetyEvent(event) {
        safety.push(event)
      },
      async finish() {
        finished++
      },
    },
  }
  return { ctx, written, events, safety, answers, finished: () => finished }
}

export const call = (name: string, args: unknown = {}) => ({ id: `call-${name}`, name, arguments: args })

export const saveCall = (code: string, value: unknown, confidence = 0.9) =>
  call('save_answer', { question_code: code, value, confidence, evidence: 'duermo poco' })
