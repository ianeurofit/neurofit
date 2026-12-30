import { requireRole } from '../../utils/requireRole'
import { consentError, loadCurrentConsent } from '../../utils/consents'
import { consentRequestError } from '#shared/utils/consent'
import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'

/**
 * HU002 RF-03: the patient accepts the version in force. Body `{ version, assessmentId? }`.
 * Creates the row in `consents` (patient, version, date; accepting again returns the same row)
 * and links it to the patient's assessment. Only a patient (401/403); 422 with the code when the
 * version is not the one in force or the id is not valid; 404 when the assessment is not theirs
 * or can no longer change.
 */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['user'])
  const body = await readBody(event).catch(() => null)

  const current = await loadCurrentConsent(event)
  const problem = consentRequestError(body, current?.version ?? null)
  if (problem) consentError(422, problem, 'Consentimiento no válido')

  const client = await serverSupabaseClient<Database>(event)
  const version = current!.version

  const inserted = await client.from('consents').insert({ patient_id: userId, version }).select('id, version, accepted_at').single()
  let consent = inserted.data
  if (inserted.error) {
    // Already accepted: the existing row is the consent.
    if (inserted.error.code !== '23505') consentError(500, 'unknown', 'No se pudo guardar el consentimiento')
    const existing = await client.from('consents').select('id, version, accepted_at').eq('patient_id', userId).eq('version', version).single()
    if (existing.error) consentError(500, 'unknown', 'No se pudo guardar el consentimiento')
    consent = existing.data
  }

  const assessmentId = (body as { assessmentId?: string }).assessmentId
  if (assessmentId) {
    const linked = await client.from('assessments').update({ consent_id: consent!.id })
      .eq('id', assessmentId).eq('patient_id', userId).select('id')
    if (linked.error) consentError(500, 'unknown', 'No se pudo vincular el consentimiento')
    if (!linked.data?.length) consentError(404, 'assessment_not_found', 'Evaluación no encontrada')
  }

  setResponseStatus(event, 201)
  return consent!
})
