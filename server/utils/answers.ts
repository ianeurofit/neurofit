import { computeScore } from '../../shared/utils/score'
import type { ScorableQuestion } from '../../shared/utils/score'
import type { AnswerState, AnswerValue, AssessmentStatus } from '../../shared/types/assessment'
import type { Database } from '../../app/types/database.types'

// HU014 RF-01: the row of `answers` for one answer, with its traceability. Used by the
// endpoints of HU011 (form), HU012 (evaluator) and HU016 (conversation).

export type AnswerInsert = Database['public']['Tables']['answers']['Insert']

export interface AnswerContext {
  assessmentId: string
  answeredBy: string
  source: Database['public']['Enums']['answer_source']
  /** `declined`: "Prefiero no responder"; `not_applicable`: hidden by a condition. */
  state?: AnswerState
  /** Conversation only (HU016): how sure the extraction is, and the words it came from. */
  confidence?: number | null
  evidence?: string | null
  needsConfirmation?: boolean
  now?: Date
}

export function buildAnswerRow(question: ScorableQuestion & { id: string }, value: AnswerValue | null, ctx: AnswerContext) {
  const state = ctx.state ?? 'answered'
  const kept = state === 'answered' ? value : null

  return {
    assessment_id: ctx.assessmentId,
    question_id: question.id,
    // specs §5: the value is stored as { v: … }.
    value: kept === null ? null : { v: kept },
    state,
    score: computeScore(question, kept),
    source: ctx.source,
    confidence: ctx.confidence ?? null,
    evidence: ctx.evidence ?? null,
    needs_confirmation: ctx.needsConfirmation ?? false,
    answered_by: ctx.answeredBy,
    answered_at: (ctx.now ?? new Date()).toISOString(),
  } satisfies AnswerInsert
}

/**
 * An error of the answers API with its code (`errors.answer.<code>` on screen). Plain, so the
 * logic runs in unit tests; the endpoint turns it into an H3 error.
 */
export class AnswerError extends Error {
  readonly data: { code: string }
  constructor(readonly statusCode: number, code: string) {
    super(code)
    this.data = { code }
  }
}

export function answerError(statusCode: number, code: string): never {
  throw new AnswerError(statusCode, code)
}

/**
 * HU013 RF-06: a completed assessment takes no more answers (409 `assessment_closed`), and a
 * question must belong to the test and version the assessment started with (422
 * `question_not_in_version`).
 */
export function assertWritable(
  assessment: { status: AssessmentStatus, test_id: string, test_version: number },
  question: { test_id: string, test_version: number },
): void {
  if (assessment.status === 'completed') answerError(409, 'assessment_closed')
  if (assessment.status === 'abandoned') answerError(409, 'assessment_abandoned')
  if (question.test_id !== assessment.test_id || question.test_version !== assessment.test_version) {
    answerError(422, 'question_not_in_version')
  }
}
