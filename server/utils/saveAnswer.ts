import { validateAnswer } from '../../shared/utils/validateAnswer'
import { answerSourceFor } from '../../shared/utils/access'
import type { AnswerQuestion } from '../../shared/utils/validateAnswer'
import type { AnswerValue, AssessmentStatus, QuestionOption } from '../../shared/types/assessment'
import type { AnswerInsert } from './answers'
import { answerError, assertWritable, buildAnswerRow } from './answers'

// HU013 RF-05 / RF-06: what `PUT /api/assessments/:id/answers/:questionCode` does, apart from
// reading and writing Supabase (the endpoint gives those as `deps`).

export interface SaveAssessment { id: string, status: AssessmentStatus, test_id: string, test_version: number }

export type SaveQuestion = AnswerQuestion & {
  id: string
  code: string
  test_id: string
  allows_decline: boolean
  active: boolean
  options: Array<Pick<QuestionOption, 'value' | 'isExclusive' | 'score'>>
}

export interface SaveAnswerDeps {
  /** The assessment, only if the caller may see it (RLS); null otherwise. */
  loadAssessment: (id: string) => Promise<SaveAssessment | null>
  /** The question with this code in the test of the assessment, null when there is none. */
  loadQuestion: (testId: string, code: string) => Promise<SaveQuestion | null>
  /** Upsert on (assessment_id, question_id) (RF-04). */
  upsert: (row: AnswerInsert & { answered_at: string }) => Promise<{ answered_at: string }>
}

export interface SaveAnswerInput {
  assessmentId: string
  questionCode: string
  /** `{ value }`, or `{ declined: true }` for "Prefiero no responder". */
  body: unknown
  userId: string
  role: 'user' | 'evaluator'
}

export async function saveAnswer(deps: SaveAnswerDeps, input: SaveAnswerInput) {
  const assessment = await deps.loadAssessment(input.assessmentId)
  if (!assessment) answerError(404, 'assessment_not_found')
  if (assessment.status === 'completed') answerError(409, 'assessment_closed')
  if (assessment.status === 'abandoned') answerError(409, 'assessment_abandoned')

  const question = await deps.loadQuestion(assessment.test_id, input.questionCode)
  if (!question || !question.active) answerError(422, 'question_not_in_version')
  // The question was read from the test of the assessment, so it carries its version.
  assertWritable(assessment, { test_id: question.test_id, test_version: assessment.test_version })

  const body = (input.body && typeof input.body === 'object' ? input.body : {}) as { value?: unknown, declined?: unknown }
  // HU012 RF-03: what an evaluator records is stored as `evaluator`, with them as its author.
  const source = answerSourceFor(input.role, 'form')

  let value: AnswerValue | null = null
  if (body.declined === true) {
    if (!question.allows_decline) answerError(422, 'decline_not_allowed')
  }
  else {
    // CA-05: the server validates again whatever the client did.
    const check = validateAnswer(question, body.value)
    if (!check.ok) answerError(422, check.code)
    value = check.value
  }

  const state = body.declined === true || value === null ? 'declined' as const : 'answered' as const
  const row = buildAnswerRow(question, value, { assessmentId: assessment.id, answeredBy: input.userId, source, state })
  const saved = await deps.upsert(row)

  // The patient never receives the score (HU014 CA-04).
  return { questionCode: question.code, value, state, source, answeredAt: saved.answered_at }
}
