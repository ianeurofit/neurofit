import { buildAnswerRow } from '../../answers'
import { canFinish } from '../../../../shared/utils/progress'
import { validateAnswer } from '../../../../shared/utils/validateAnswer'
import type { AnswerValue } from '../../../../shared/types/assessment'
import type { LlmTool, LlmToolCall } from '../types'
import { checkWords, decideSave } from './saveAnswer'
import type { SaveAnswerArgs } from './saveAnswer'
import type { ExtractionAction, ToolContext, ToolResult } from './types'

// HU016: the only things the model can do. It proposes; the server validates, decides and
// writes, and records every action.

const MAX_RETRIES = 2
const LAST_CODES = 10
const ESCALATIONS = ['self_harm', 'acute_neuro', 'other']

const object = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })
const code = { type: 'string', description: 'Code of the question' }
const quote = { type: 'string', description: 'The words of the patient it comes from' }

export const TOOLS: LlmTool[] = [
  { name: 'get_conversation_state', description: 'Which questions are still pending and which need to be confirmed.', parameters: object({}) },
  {
    name: 'save_answer',
    description: 'Stores what the patient said as the answer of one question. Call it once per question.',
    parameters: object({
      question_code: code,
      value: { description: 'The value of the chosen option or options, or the number, boolean or text', anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }, { type: 'array', items: { type: 'string' } }] },
      confidence: { type: 'number', minimum: 0, maximum: 1, description: 'How sure you are that this is what they meant' },
      evidence: quote,
    }),
  },
  { name: 'flag_for_confirmation', description: 'Marks a stored answer that has to be confirmed with the patient.', parameters: object({ question_code: code }) },
  { name: 'mark_not_answered', description: 'The patient prefers not to answer a question.', parameters: object({ question_code: code }) },
  {
    name: 'escalate_safety',
    description: 'Call it at once when the patient shows a risk to their life or a sudden neurological symptom.',
    parameters: object({ kind: { type: 'string', enum: ESCALATIONS }, evidence: quote }),
  },
  { name: 'finish_assessment', description: 'Closes the assessment once nothing required is pending.', parameters: object({}) },
]

type Args = Record<string, unknown>

const text = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

function saveArgs(args: Args): args is Args & SaveAnswerArgs {
  return text(args.question_code) && args.value !== undefined && args.value !== null && text(args.evidence)
    && typeof args.confidence === 'number' && args.confidence >= 0 && args.confidence <= 1
}

async function record(ctx: ToolContext, action: ExtractionAction, questionId: string | null, payload: Args) {
  await ctx.repo.addEvent({ assessmentId: ctx.assessmentId, messageId: ctx.messageId, questionId, action, payload })
}

/** CA-04: the model may try again twice in a turn; then it has to answer the patient. */
async function reject(ctx: ToolContext, call: LlmToolCall, error: string, questionId: string | null = null): Promise<ToolResult> {
  await record(ctx, 'rejected', questionId, { tool: call.name, error, arguments: call.arguments ?? null })
  ctx.state.retries++
  const retriesLeft = Math.max(MAX_RETRIES - ctx.state.retries, 0)
  return { ok: false, error, retriesLeft, stop: ctx.state.retries > MAX_RETRIES }
}

/** HU018: tells the model when it is time to sum up. */
const closing = (ctx: ToolContext) => (ctx.state.pending.length ? {} : { allResolved: true, next: 'Sum up and ask the patient to confirm before finish_assessment.' })

/** Pending questions and the last topics, after something changed. */
async function track(ctx: ToolContext, questionCode?: string) {
  const check = canFinish(await ctx.repo.questions(), await ctx.repo.answers())
  ctx.state.pending = check.ok ? [] : check.pending
  if (questionCode) ctx.state.lastCodes = [...ctx.state.lastCodes.filter(item => item !== questionCode), questionCode].slice(-LAST_CODES)
}

async function escalate(call: LlmToolCall, args: Args, ctx: ToolContext): Promise<ToolResult> {
  const kind = ESCALATIONS.includes(args.kind as string) ? args.kind as string : 'other'
  await record(ctx, 'escalated', null, { tool: call.name, kind, evidence: text(args.evidence) ? args.evidence : null })
  // HU019: the turn stores the alert and shows the lines; the conversation goes on.
  return { ok: true, escalated: kind }
}

/** HU019 CA-04: whatever the model says, the assessment is the one of the session. */
export function bindContext(call: LlmToolCall, ctx: ToolContext): LlmToolCall {
  const args = call.arguments
  if (!args || typeof args !== 'object') return call
  return { ...call, arguments: { ...args, assessment_id: ctx.assessmentId } }
}

export async function runTool(call: LlmToolCall, ctx: ToolContext): Promise<ToolResult> {
  const args = (call.arguments && typeof call.arguments === 'object' ? call.arguments : {}) as Args

  // Safety first: no limit, state or missing argument stops it.
  if (call.name === 'escalate_safety') return escalate(call, args, ctx)

  if (ctx.state.retries > MAX_RETRIES) return { ok: false, error: 'retries_exhausted', stop: true }
  if (!TOOLS.some(tool => tool.name === call.name)) return reject(ctx, call, 'unknown_tool')

  if (call.name === 'get_conversation_state') {
    await track(ctx)
    const answers = await ctx.repo.answers()
    return {
      ok: true,
      pending: ctx.state.pending,
      toConfirm: answers.filter(answer => answer.needsConfirmation).map(answer => answer.questionCode),
      lastCodes: ctx.state.lastCodes,
      ...closing(ctx),
    }
  }

  const { status } = await ctx.repo.assessment()
  if (status === 'completed') return { ok: false, error: 'assessment_closed', stop: true }
  if (status === 'abandoned') return { ok: false, error: 'assessment_abandoned', stop: true }

  if (call.name === 'finish_assessment') {
    await track(ctx)
    if (ctx.state.pending.length) {
      await record(ctx, 'finish_rejected', null, { pending: ctx.state.pending })
      return { ok: false, error: 'pending_required', pending: ctx.state.pending }
    }
    // HU018 RF-03: never without the patient saying yes to the summary.
    if (ctx.confirmed !== true) {
      await record(ctx, 'finish_rejected', null, { reason: 'not_confirmed' })
      return { ok: false, error: 'needs_confirmation' }
    }
    await ctx.repo.finish()
    await record(ctx, 'finished', null, {})
    return { ok: true, stop: true }
  }

  const complete = call.name === 'save_answer' ? saveArgs(args) : text(args.question_code)
  if (!complete) return reject(ctx, call, 'invalid_arguments')

  const questionCode = args.question_code as string
  const question = (await ctx.repo.questions()).find(item => item.code === questionCode)
  if (!question) return reject(ctx, call, 'question_not_in_version')
  const stored = (await ctx.repo.answers()).find(answer => answer.questionCode === questionCode)

  if (call.name === 'flag_for_confirmation') {
    if (!stored) return reject(ctx, call, 'nothing_to_confirm', question.id)
    await ctx.repo.flagAnswer(question.id)
    await record(ctx, 'needs_confirmation', question.id, { tool: call.name })
    await track(ctx, questionCode)
    return { ok: true, flagged: questionCode }
  }

  const row = { assessmentId: ctx.assessmentId, answeredBy: ctx.answeredBy, source: ctx.source ?? 'conversation' }

  if (call.name === 'mark_not_answered') {
    if (!question.allows_decline) return reject(ctx, call, 'decline_not_allowed', question.id)
    await ctx.repo.upsertAnswer(buildAnswerRow(question, null, { ...row, state: 'declined' }))
    await record(ctx, 'not_answered', question.id, { tool: call.name })
    await track(ctx, questionCode)
    return { ok: true, declined: questionCode, ...closing(ctx) }
  }

  const input = args as Args & SaveAnswerArgs
  const decision = decideSave(input, question, ctx.threshold)
  if (typeof decision === 'object') return reject(ctx, call, decision.reject, question.id)

  // The validated value: text trimmed, repeated options removed.
  const value = (validateAnswer(question, input.value) as { value: AnswerValue }).value
  // HU017: the words are checked against the value; they never change it.
  const words = checkWords(question, value, input.evidence, ctx.locale)
  if (words === 'needs_anchor' || words === 'needs_clarification') {
    // Not a mistake of the model: it has to ask the patient, and no retry is spent.
    await record(ctx, 'rejected', question.id, { tool: call.name, error: words, evidence: input.evidence })
    return { ok: false, error: words }
  }
  const needsConfirmation = decision === 'confirm' || words === 'disagree'
  await ctx.repo.upsertAnswer(buildAnswerRow(question, value, { ...row, confidence: input.confidence, evidence: input.evidence, needsConfirmation }))
  const action = needsConfirmation ? 'needs_confirmation' : stored ? 'updated' : 'saved'
  await record(ctx, action, question.id, { value, confidence: input.confidence, evidence: input.evidence })
  await track(ctx, questionCode)
  return { ok: true, saved: questionCode, needsConfirmation, ...closing(ctx) }
}
