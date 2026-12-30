import type { UserRole } from '../types/user'
import type { AnswerSource, AssessmentMode } from '../types/assessment'

// HU012: who may open an assessment, with what source their answers are stored, and the
// clinical note of a section. RLS applies the same rules in the database (private.*).

export interface Assignment { evaluator_id: string, patient_id: string }

/**
 * RF-02: the patient opens their own assessments; an evaluator only those of a patient assigned
 * to them (`evaluator_patients`); the superuser every one.
 */
export function canAccessAssessment(user: { id: string, role: UserRole }, assessment: { patient_id: string }, assignments: Assignment[]): boolean {
  if (user.role === 'superuser') return true
  if (user.role === 'user') return assessment.patient_id === user.id
  return assignments.some(item => item.evaluator_id === user.id && item.patient_id === assessment.patient_id)
}

/** RF-03: what an evaluator records is `evaluator`; the patient answers by form or conversation. */
export function answerSourceFor(role: UserRole, mode: AssessmentMode): AnswerSource {
  if (role !== 'user') return 'evaluator'
  return mode === 'conversation' ? 'conversation' : 'form'
}

/** RF-05: the longest clinical note of a section (the database checks it too). */
export const SECTION_NOTE_MAX = 2000

export type SectionNoteCheck = { ok: true, note: string | null } | { ok: false, code: 'note_invalid' | 'note_too_long' }

/** Body `{ note }`: trimmed; an empty note means "no note" (it is deleted). */
export function validateSectionNote(body: unknown): SectionNoteCheck {
  const note = body && typeof body === 'object' ? (body as { note?: unknown }).note : undefined
  if (typeof note !== 'string') return { ok: false, code: 'note_invalid' }
  const trimmed = note.trim()
  if (trimmed.length > SECTION_NOTE_MAX) return { ok: false, code: 'note_too_long' }
  return { ok: true, note: trimmed || null }
}
