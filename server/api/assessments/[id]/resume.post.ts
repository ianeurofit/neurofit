import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { resumeAssessment } from '../../../utils/assessmentResume'
import { AnswerError } from '../../../utils/answers'
import { loadCurrentConsent } from '../../../utils/consents'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { AssessmentStatus } from '#shared/types/assessment'

/**
 * HU018 RF-06: resumes an abandoned assessment. The owner or the assigned evaluator (401/403);
 * 404 when not visible; 409 `assessment_not_abandoned` or `consent_required`.
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['user', 'evaluator'])
  const id = uuidParam(event, 'id')
  const client = await serverSupabaseClient<Database>(event)

  try {
    return await resumeAssessment({
      async load(assessmentId) {
        const { data } = await client.from('assessments').select('status, patient_id').eq('id', assessmentId).maybeSingle()
        return data?.patient_id ? { status: data.status as AssessmentStatus, patientId: data.patient_id } : null
      },
      // An evaluator cannot read the consents of a patient (RLS); the assessment was read first.
      async loadConsents(patientId) {
        const { data, error } = await serverSupabaseServiceRole<Database>(event).from('consents').select('id, version').eq('patient_id', patientId)
        if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo leer el consentimiento' })
        return data
      },
      currentConsentVersion: async () => (await loadCurrentConsent(event))?.version ?? null,
      async resume(assessmentId, consentId) {
        const { error } = await client.from('assessments').update({ status: 'in_progress', consent_id: consentId }).eq('id', assessmentId)
        if (error) throw createError({ statusCode: error.code === '42501' ? 403 : 500, statusMessage: 'No se pudo reanudar la evaluación' })
      },
    }, id)
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
