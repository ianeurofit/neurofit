import { startAssessment, toFormAnswer, toFormQuestion } from '../../shared/utils/assessment'
import type { buildAssessment } from '../../shared/utils/assessment'
import type { TestStatus, AssessmentView, AssessmentStatus, FormSection, LocalizedText } from '../../shared/types/assessment'
import type { DbClient } from './testStructure'
import { answerError } from './answers'

// HU011 / HU002: what `POST /api/assessments` does, apart from reading and writing Supabase.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type AssessmentInsert = Omit<ReturnType<typeof buildAssessment>, 'status'> & { status: 'in_progress' }

export interface CreateAssessmentDeps {
  loadTest: (testId: string) => Promise<{ id: string, status: TestStatus, version: number } | null>
  currentConsentVersion: () => Promise<string | null>
  /** The consents of the patient (read on the server: an evaluator cannot read them). */
  loadConsents: (patientId: string) => Promise<Array<{ id: string, version: string }>>
  /** An assessment of this patient and test still open (not started or in progress). */
  findOpen: (testId: string, patientId: string) => Promise<string | null>
  /** Whether the evaluator is assigned to the patient. */
  isAssigned: (evaluatorId: string, patientId: string) => Promise<boolean>
  insert: (row: AssessmentInsert) => Promise<string>
}

export interface CreateAssessmentInput {
  testId: unknown
  userId: string
  role: 'user' | 'evaluator'
  /** HU012: the patient an evaluator answers for. */
  patientId?: unknown
}

/**
 * A patient starts (or resumes, CA-04) an assessment of a published test; an evaluator does it
 * for an assigned patient. Either way the patient needs a consent of the version in force
 * (HU002 CA-05): with it the assessment starts `in_progress`, linked to that consent.
 */
export async function createAssessment(deps: CreateAssessmentDeps, input: CreateAssessmentInput): Promise<{ id: string, created: boolean }> {
  let patientId = input.userId
  if (input.role === 'evaluator') {
    if (typeof input.patientId !== 'string' || !UUID.test(input.patientId)) answerError(422, 'patient_required')
    patientId = input.patientId
    if (!(await deps.isAssigned(input.userId, patientId))) answerError(403, 'patient_not_assigned')
  }

  const test = typeof input.testId === 'string' && UUID.test(input.testId) ? await deps.loadTest(input.testId) : null
  if (!test) answerError(422, 'test_unavailable')

  const open = await deps.findOpen(test.id, patientId)
  if (open) return { id: open, created: false }

  const started = startAssessment(test, {
    patientId,
    evaluatorId: input.role === 'evaluator' ? input.userId : null,
    mode: 'form',
  }, { consents: await deps.loadConsents(patientId), currentVersion: await deps.currentConsentVersion() })

  if (!started.ok) answerError(started.code === 'consent_required' ? 409 : 422, started.code)

  return { id: await deps.insert({ ...started.assessment, status: 'in_progress' }), created: true }
}

// --- Reading an assessment (GET /api/assessments/:id and its completion) ---------------------

interface ViewClients {
  /** The caller's session: RLS decides whether they may see the assessment and its answers. */
  user: DbClient
  /** Service role, only after RLS let the caller see the assessment: the questions of its
   * version even when that version is no longer published. Scores never leave this function. */
  admin: DbClient
}

const QUESTION_FIELDS = 'id, section_id, code, prompt, type, config, required, allows_decline, position, depends_on, active, options:question_options(value, label, position, is_exclusive)'

/** The assessment with its questionnaire and answers, or null when the caller cannot see it. */
export async function loadAssessmentView({ user, admin }: ViewClients, id: string): Promise<AssessmentView | null> {
  const { data: assessment, error } = await user.from('assessments')
    .select('id, patient_id, status, test_id, test_version, started_at, completed_at').eq('id', id).maybeSingle()
  if (error) throw new Error('assessment_read_failed')
  // HU025: an anonymised assessment has no patient and is nobody's to open.
  if (!assessment?.patient_id) return null

  const [test, sections, questions, answers] = await Promise.all([
    admin.from('tests').select('code, title').eq('id', assessment.test_id).single(),
    admin.from('test_sections').select('id, code, title, position').eq('test_id', assessment.test_id).order('position'),
    admin.from('questions').select(QUESTION_FIELDS).eq('test_id', assessment.test_id).eq('active', true),
    user.from('answers').select('question_id, value, state, source').eq('assessment_id', id),
  ])
  if (test.error || sections.error || questions.error || answers.error) throw new Error('assessment_read_failed')

  const byPosition = new Map((sections.data as FormSection[]).map(section => [section.id, section.position]))
  const formQuestions = (questions.data as Parameters<typeof toFormQuestion>[0][]).map(toFormQuestion)
    .sort((a, b) => (byPosition.get(a.sectionId) ?? 0) - (byPosition.get(b.sectionId) ?? 0) || a.position - b.position)
  const codeById = new Map(formQuestions.map(question => [question.id, question.code]))

  return {
    assessment: {
      id: assessment.id,
      patientId: assessment.patient_id,
      status: assessment.status as AssessmentStatus,
      testId: assessment.test_id,
      testVersion: assessment.test_version,
      startedAt: assessment.started_at,
      completedAt: assessment.completed_at,
    },
    test: { code: test.data.code, title: test.data.title as LocalizedText },
    sections: sections.data as FormSection[],
    questions: formQuestions,
    answers: (answers.data as Array<{ question_id: string, value: unknown, state: string, source: string }>)
      .flatMap(row => toFormAnswer(row, codeById) ?? []),
  }
}
