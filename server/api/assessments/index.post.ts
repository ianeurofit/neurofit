import { requireRole } from '../../utils/requireRole'
import { AnswerError } from '../../utils/answers'
import { createAssessment } from '../../utils/assessments'
import { loadCurrentConsent } from '../../utils/consents'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { TestStatus } from '#shared/types/assessment'

/**
 * HU011 / HU002: starts an assessment of a published test, or returns the one still open
 * (CA-04: resume). Body `{ testId, patientId? }` (`patientId` when an evaluator starts it for an
 * assigned patient, HU012). 401/403 by role; 409 `consent_required` (HU002 RF-02); 422
 * `test_unavailable` / `patient_required`; 403 `patient_not_assigned`. 201 when created.
 */
export default defineEventHandler(async (event) => {
  const { userId, role } = await requireRole(event, ['user', 'evaluator'])
  const body = (await readBody(event).catch(() => null)) ?? {}
  const client = await serverSupabaseClient<Database>(event)
  // An evaluator cannot read the consents of a patient (RLS): the server reads them once it
  // knows the evaluator is assigned to that patient.
  const admin = serverSupabaseServiceRole<Database>(event)

  try {
    const result = await createAssessment({
      async loadTest(id) {
        const { data } = await client.from('tests').select('id, status, version').eq('id', id).maybeSingle()
        return data && { ...data, status: data.status as TestStatus }
      },
      currentConsentVersion: async () => (await loadCurrentConsent(event))?.version ?? null,
      async loadConsents(patientId) {
        const { data, error } = await admin.from('consents').select('id, version').eq('patient_id', patientId)
        if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo leer el consentimiento' })
        return data
      },
      async findOpen(testId, patientId) {
        const { data } = await client.from('assessments').select('id')
          .eq('test_id', testId).eq('patient_id', patientId).in('status', ['not_started', 'in_progress', 'abandoned'])
          .order('created_at', { ascending: false }).limit(1)
        return data?.[0]?.id ?? null
      },
      async isAssigned(evaluatorId, patientId) {
        const { data } = await client.from('evaluator_patients').select('patient_id')
          .eq('evaluator_id', evaluatorId).eq('patient_id', patientId).maybeSingle()
        return Boolean(data)
      },
      async insert(row) {
        const { data, error } = await client.from('assessments').insert(row).select('id').single()
        if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo crear la evaluación' })
        return data.id
      },
    }, { testId: body.testId, patientId: body.patientId, userId, role: role === 'evaluator' ? 'evaluator' : 'user' })

    setResponseStatus(event, result.created ? 201 : 200)
    return result
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
