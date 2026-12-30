import { canAccessAssessment, validateSectionNote } from '../../shared/utils/access'
import type { Assignment } from '../../shared/utils/access'
import type { SectionNote } from '../../shared/types/assessment'
import { answerError } from './answers'

// HU012 RF-05: what `PUT /api/assessments/:id/sections/:sectionId/note` does, apart from
// reading and writing Supabase (the endpoint gives those as `deps`).

export interface SectionNoteDeps {
  /** The assessment, read on the server so a not assigned evaluator gets 403 and not 404. */
  loadAssessment: (id: string) => Promise<{ id: string, patient_id: string, test_id: string } | null>
  /** The patients assigned to the caller. */
  loadAssignments: (evaluatorId: string) => Promise<Assignment[]>
  sectionInTest: (testId: string, sectionId: string) => Promise<boolean>
  /** Upsert on (assessment_id, section_id, evaluator_id), with the caller's session (RLS). */
  upsert: (row: { assessment_id: string, section_id: string, evaluator_id: string, note: string }) => Promise<{ note: string, updated_at: string }>
  remove: (assessmentId: string, sectionId: string, evaluatorId: string) => Promise<void>
}

export interface SectionNoteInput {
  assessmentId: string
  sectionId: string
  body: unknown
  user: { id: string, role: 'evaluator' }
}

/** Saves (or, when empty, deletes) the note of the evaluator for one section. */
export async function saveSectionNote(deps: SectionNoteDeps, input: SectionNoteInput): Promise<SectionNote> {
  const check = validateSectionNote(input.body)
  if (!check.ok) answerError(422, check.code)

  const assessment = await deps.loadAssessment(input.assessmentId)
  if (!assessment) answerError(404, 'assessment_not_found')
  // CA-02: only the evaluator assigned to the patient (RLS says the same).
  if (!canAccessAssessment(input.user, assessment, await deps.loadAssignments(input.user.id))) answerError(403, 'patient_not_assigned')
  if (!(await deps.sectionInTest(assessment.test_id, input.sectionId))) answerError(404, 'section_not_found')

  if (check.note === null) {
    await deps.remove(assessment.id, input.sectionId, input.user.id)
    return { sectionId: input.sectionId, note: null, updatedAt: null }
  }

  const saved = await deps.upsert({ assessment_id: assessment.id, section_id: input.sectionId, evaluator_id: input.user.id, note: check.note })
  return { sectionId: input.sectionId, note: saved.note, updatedAt: saved.updated_at }
}
