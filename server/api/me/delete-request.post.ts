import { AnswerError } from '../../utils/answers'
import { anonymizePatient, processDeletion } from '../../utils/privacy'
import { requireRole } from '../../utils/requireRole'
import type { Database } from '~~/app/types/database.types'
import { serverSupabaseServiceRole } from '#supabase/server'

/**
 * HU025 CA-02: the patient deletes their data and account. Irreversible: it needs
 * `{ confirm: true }` (401/403; 422 `confirmation_required`).
 */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['user'])
  const admin = serverSupabaseServiceRole<Database>(event)
  const fail = (step: string) => createError({ statusCode: 500, statusMessage: 'No se pudo eliminar la cuenta', data: { step } })

  try {
    return await processDeletion({
      async createRequest(patientId) {
        const { data, error } = await admin.from('data_requests').insert({ patient_id: patientId, kind: 'delete' }).select('id').single()
        if (error) throw fail('request')
        return data.id
      },
      anonymize: patientId => anonymizePatient(admin, patientId),
      async deleteAccount(patientId) {
        const { error } = await admin.auth.admin.deleteUser(patientId)
        if (error) throw fail('account')
      },
      async completeRequest(requestId) {
        const { error } = await admin.from('data_requests').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', requestId)
        if (error) throw fail('complete')
      },
    }, userId, await readBody(event))
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
