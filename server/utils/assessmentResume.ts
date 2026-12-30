import type { AssessmentStatus } from '../../shared/types/assessment'
import { answerError } from './answers'

// HU018 RF-06: after 30 days without activity it takes an explicit step to go on.

export interface ResumeDeps {
  /** The assessment, only if the caller may see it (RLS); null otherwise. */
  load: (id: string) => Promise<{ status: AssessmentStatus, patientId: string } | null>
  loadConsents: (patientId: string) => Promise<Array<{ id: string, version: string }>>
  currentConsentVersion: () => Promise<string | null>
  resume: (id: string, consentId: string) => Promise<void>
}

export async function resumeAssessment(deps: ResumeDeps, id: string) {
  const assessment = await deps.load(id)
  if (!assessment) answerError(404, 'assessment_not_found')
  if (assessment.status !== 'abandoned') answerError(409, 'assessment_not_abandoned')

  // HU002: the consent in force, as when it was started.
  const version = await deps.currentConsentVersion()
  const consent = (await deps.loadConsents(assessment.patientId)).find(item => item.version === version)
  if (!consent) answerError(409, 'consent_required')

  await deps.resume(id, consent.id)
  return { id, status: 'in_progress' as const }
}
