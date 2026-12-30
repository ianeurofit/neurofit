import type { AssessmentStatus } from '../../shared/types/assessment'
import { answerError } from './answers'

// HU018 RF-05: the patient moves from the conversation to the form.

export interface SwitchModeDeps {
  /** The assessment, only if the caller may see it (RLS); null otherwise. */
  load: (id: string) => Promise<{ status: AssessmentStatus } | null>
  update: (id: string, mode: 'mixed') => Promise<void>
}

export async function switchMode(deps: SwitchModeDeps, id: string, body: unknown) {
  if ((body as { mode?: unknown } | null)?.mode !== 'mixed') answerError(422, 'invalid_mode')
  const assessment = await deps.load(id)
  if (!assessment) answerError(404, 'assessment_not_found')
  if (assessment.status === 'completed') answerError(409, 'assessment_closed')
  if (assessment.status === 'abandoned') answerError(409, 'assessment_abandoned')

  await deps.update(id, 'mixed')
  return { id, mode: 'mixed' as const }
}
