import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { loadAssessmentView } from '../../../utils/assessments'
import { canAccessAssessment } from '#shared/utils/access'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'

/**
 * HU011: the assessment with its sections, questions (without score, weight nor clinical note)
 * and saved answers, to answer it or resume it (CA-04). The patient who owns it, the assigned
 * evaluator or a superuser (401/403); 403 `patient_not_assigned` for an evaluator and a patient
 * not assigned to them (HU012); 404 when RLS does not let the caller see it.
 */
export default defineEventHandler(async (event) => {
  const { userId, role } = await requireRole(event, ['user', 'evaluator', 'superuser'])
  const id = uuidParam(event, 'id')
  const user = await serverSupabaseClient<Database>(event)
  const admin = serverSupabaseServiceRole<Database>(event)

  const view = await loadAssessmentView({ user, admin }, id).catch(() => {
    throw createError({ statusCode: 500, statusMessage: 'No se pudo leer la evaluación' })
  })

  // HU012 CA-02: an evaluator gets 403 for the assessment of a patient not assigned to them.
  if (!view && role === 'evaluator') {
    const { data: assessment } = await admin.from('assessments').select('patient_id').eq('id', id).maybeSingle()
    const { data: assignments } = await user.from('evaluator_patients').select('evaluator_id, patient_id').eq('evaluator_id', userId)
    const patientId = assessment?.patient_id
    if (patientId && !canAccessAssessment({ id: userId, role }, { patient_id: patientId }, assignments ?? [])) {
      throw createError({ statusCode: 403, statusMessage: 'Paciente no asignado', data: { code: 'patient_not_assigned' } })
    }
  }
  if (!view) throw createError({ statusCode: 404, statusMessage: 'Evaluación no encontrada', data: { code: 'assessment_not_found' } })
  return view
})
