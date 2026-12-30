import type { Answer, AnswerSource, AnswerState, AnswerValue, AssessmentMode, AssessmentStatus, Condition, FormQuestion, LocalizedText, QuestionType, TestStatus } from '../types/assessment'
import { hasValidConsent } from './consent'
import { reconcileHidden } from './conditions'
import type { VisibilityQuestion } from './conditions'
import { canFinish } from './progress'

// HU007 RF-05 / RF-06: only a published test can be started, and every assessment remembers the
// version it started with. HU002 RF-02 / RF-05: nobody starts one, not even an evaluator, without
// a consent of the patient for the version in force. `POST /api/assessments` arrives with HU011.

interface StartableTest { id: string, status: TestStatus, version: number }

export interface AssessmentStart {
  patientId: string
  evaluatorId: string | null
  mode: AssessmentMode
}

/** HU002: the consents of the patient and the version of the text in force. */
export interface ConsentState {
  consents: Array<{ id: string, version: string }>
  currentVersion: string | null
}

/** The row of a new assessment: `test_version` is copied from the test, linked to its consent. */
export function buildAssessment(test: StartableTest, input: AssessmentStart, consentId: string) {
  return {
    test_id: test.id,
    test_version: test.version,
    patient_id: input.patientId,
    evaluator_id: input.evaluatorId,
    mode: input.mode,
    status: 'not_started' as const,
    consent_id: consentId,
  }
}

export function startAssessment(test: StartableTest, input: AssessmentStart, consent: ConsentState):
  { ok: true, assessment: ReturnType<typeof buildAssessment> } | { ok: false, code: 'test_unavailable' | 'consent_required' } {
  if (test.status !== 'published') return { ok: false, code: 'test_unavailable' }
  if (!hasValidConsent(consent.consents, consent.currentVersion)) return { ok: false, code: 'consent_required' }

  const accepted = consent.consents.find(item => item.version === consent.currentVersion)!
  return { ok: true, assessment: buildAssessment(test, input, accepted.id) }
}

export type CompleteResult =
  | { ok: true, update: { status: 'completed', completed_at: string }, notApplicable: string[] }
  | { ok: false, code: 'assessment_closed' | 'assessment_abandoned' | 'pending_questions', pending: string[] }

/**
 * HU011 RF-06 / RF-08: finishing an assessment. It needs every visible required question
 * resolved (answered or declined); answers of questions now hidden become `not_applicable`.
 */
export function completeAssessment(
  assessment: { status: AssessmentStatus },
  questions: Array<VisibilityQuestion & { required: boolean }>,
  answers: Answer[],
  now = new Date(),
): CompleteResult {
  if (assessment.status === 'completed') return { ok: false, code: 'assessment_closed', pending: [] }
  if (assessment.status === 'abandoned') return { ok: false, code: 'assessment_abandoned', pending: [] }

  const check = canFinish(questions, answers)
  if (!check.ok) return { ok: false, code: 'pending_questions', pending: check.pending }

  return { ok: true, update: { status: 'completed', completed_at: now.toISOString() }, notApplicable: reconcileHidden(questions, answers) }
}

interface QuestionRow {
  id: string
  section_id: string
  code: string
  prompt: unknown
  type: string
  config: unknown
  required: boolean
  allows_decline: boolean
  position: number
  depends_on: unknown
  options: Array<{ value: string, label: unknown, position: number, is_exclusive: boolean }>
}

/** HU011: the row of a question, reduced to what the form needs (HU014 CA-04: no score). */
export function toFormQuestion(row: QuestionRow): FormQuestion {
  return {
    id: row.id,
    sectionId: row.section_id,
    code: row.code,
    prompt: row.prompt as LocalizedText,
    type: row.type as QuestionType,
    config: (row.config ?? {}) as Record<string, unknown>,
    required: row.required,
    allowsDecline: row.allows_decline,
    position: row.position,
    dependsOn: (row.depends_on ?? null) as Condition | null,
    options: [...row.options].sort((a, b) => a.position - b.position)
      .map(option => ({ value: option.value, label: option.label as LocalizedText, isExclusive: option.is_exclusive })),
  }
}

/** HU011 CA-04: a stored answer by question code, its value unwrapped from `{ v }`. */
export function toFormAnswer(row: { question_id: string, value: unknown, state: string, source?: string }, codeById: Map<string, string>): Answer | null {
  const questionCode = codeById.get(row.question_id)
  if (!questionCode) return null
  const value = row.value && typeof row.value === 'object' && 'v' in row.value ? (row.value as { v: AnswerValue }).v : null
  const answer: Answer = { questionCode, value, state: row.state as AnswerState }
  // HU012 CA-04: the evaluator tells who gave each answer.
  if (row.source) answer.source = row.source as AnswerSource
  return answer
}
