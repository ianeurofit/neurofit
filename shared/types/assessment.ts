// Shared contracts of the evaluation module (specs.md §8).
export type Locale = 'es' | 'en'
export type LocalizedText = { es: string, en?: string }

export type TestStatus = 'draft' | 'published' | 'archived'

export interface TestSummary {
  id: string
  code: string
  title: LocalizedText
  description: LocalizedText | null
  version: number
  status: TestStatus
  created_at: string
}

export interface SectionSummary {
  id: string
  test_id: string
  code: string
  title: LocalizedText
  domain: string
  position: number
  question_count: number
}

export interface TestDetail extends TestSummary {
  sections: SectionSummary[]
}

/** An option as a question stores it (specs.md §8). */
export interface QuestionOption {
  value: string
  label: LocalizedText
  score: number | null
  isExclusive: boolean
}

export interface ScaleOption {
  value: string
  label: { es: string, en: string }
  score: number | null
  position: number
}

export interface Scale {
  code: string
  name: { es: string, en: string }
  options: ScaleOption[]
}

export type QuestionType = 'single_choice' | 'multiple_choice' | 'true_false'
  | 'numeric_scale' | 'agreement' | 'numeric_free' | 'open_text'

export type QuestionDirection = 'higher_is_risk' | 'higher_is_protective' | 'neutral'

/** A question as the admin API returns it (HU005), with its options in order. */
export interface QuestionDetail {
  id: string
  test_id: string
  section_id: string
  code: string
  prompt: LocalizedText
  type: QuestionType
  config: Record<string, unknown>
  required: boolean
  allows_decline: boolean
  position: number
  variable: string | null
  direction: QuestionDirection
  weight: number | null
  source: string | null
  conversational_hint: ConversationalHint | null
  /** HU033: review state of the hint; a question is published only with it approved. */
  hint_status?: HintStatus
  doc_ref: string | null
  clinical_note: string | null
  depends_on: Condition | null
  active: boolean
  /** HU034: a draft item (Module 9): published with a warning and without weight. */
  is_draft_content?: boolean
  options: QuestionOption[]
}

/** HU033: one phrase a person might say, and the answer value it stands for (HU017). */
export interface HintExample { text: string, locale: 'es' | 'en', value: string }

/** HU033: how the assistant brings up a question; `sensitive` adds the tact instruction. */
export type ConversationalHint = LocalizedText & { examples?: HintExample[], sensitive?: boolean }

export type HintStatus = 'draft' | 'approved'

export type ConditionOperator = 'eq' | 'neq' | 'in' | 'any_eq'

/**
 * "Show this question only if …" (specs.md §8). One condition per question (HU006).
 * HU032: with `any_eq`, `questionCodes` lists several questions ("alguna de estas preguntas vale
 * X"); `questionCode` is then the first of them.
 */
export interface Condition { questionCode: string, op: ConditionOperator, value: unknown, questionCodes?: string[] }

/** An answer and its state (specs.md §8). `not_applicable`: hidden by a condition after it was answered. */
export type AnswerValue = string | string[] | boolean | number
export type AnswerState = 'answered' | 'declined' | 'not_applicable'
/** HU014 / HU012: who gave the answer: the patient by form or conversation, or the evaluator. */
export type AnswerSource = 'form' | 'conversation' | 'evaluator'
export interface Answer { questionCode: string, value: AnswerValue | null, state: AnswerState, source?: AnswerSource }

/** A question inside a whole test tree (HU007): what a new version copies. */
export type TreeQuestion = Omit<QuestionDetail, 'id' | 'test_id' | 'section_id'> & {
  id?: string
  test_id?: string
  section_id?: string
  alert_rule: Record<string, unknown> | null
  is_draft_content: boolean
}

export interface TreeSection {
  id?: string
  code: string
  title: LocalizedText
  domain: string
  position: number
  is_draft_content: boolean
  questions: TreeQuestion[]
}

/** A test with its sections, questions and options, in order (HU007). */
export interface TestTree {
  id?: string
  code: string
  title: LocalizedText
  description: LocalizedText | null
  version: number
  status: TestStatus
  parent_test_id: string | null
  sections: TreeSection[]
}

export type AssessmentMode = 'form' | 'conversation' | 'mixed'
export type AssessmentStatus = 'not_started' | 'in_progress' | 'completed' | 'abandoned'

/** HU036: alert levels, lowest to highest. */
export type AlertLevel = 'green' | 'yellow' | 'orange' | 'red'

/** HU036: an alert rule expression, stored in alert_rules.expression. */
export type AlertExpression =
  | { all: AlertExpression[] }
  | { any: AlertExpression[] }
  | { code: string, eq: AnswerValue }
  | { code: string, in: AnswerValue[] }
  | { code: string, gte: number }
  | { count: { codes: string[], value: AnswerValue, gte: number } }

export interface AlertRule { code: string, level: AlertLevel, expression: AlertExpression, message: LocalizedText, active: boolean }

/** HU036: an alert raised by an assessment (stored in assessment_results.findings.alerts, HU020). */
export interface Alert { code: string, level: AlertLevel, message: LocalizedText }

/** HU011: a question as the assessment form shows it: no score, weight, clinical note nor hint. */
export interface FormQuestion {
  id: string
  sectionId: string
  code: string
  prompt: LocalizedText
  type: QuestionType
  config: Record<string, unknown>
  required: boolean
  allowsDecline: boolean
  position: number
  dependsOn: Condition | null
  options: Array<{ value: string, label: LocalizedText, isExclusive: boolean }>
}

export interface FormSection { id: string, code: string, title: LocalizedText, position: number }

/** HU011: `GET /api/assessments/:id`. */
export interface AssessmentView {
  assessment: { id: string, patientId: string, status: AssessmentStatus, testId: string, testVersion: number, startedAt: string | null, completedAt: string | null }
  test: { code: string, title: LocalizedText }
  sections: FormSection[]
  questions: FormQuestion[]
  answers: Answer[]
}

/** HU012 RF-05: the clinical note of the evaluator for one section (never sent to a patient). */
export interface SectionNote { sectionId: string, note: string | null, updatedAt: string | null }
