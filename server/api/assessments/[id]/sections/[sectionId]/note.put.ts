import { requireRole } from '../../../../../utils/requireRole'
import { uuidParam } from '../../../../../utils/testStructure'
import { AnswerError } from '../../../../../utils/answers'
import { saveSectionNote } from '../../../../../utils/sectionNotes'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'

/**
 * HU012 RF-05: the clinical note of the evaluator for one section, never visible to the patient.
 * Body `{ note }` (empty deletes it). Only an evaluator (401/403); 403 `patient_not_assigned`
 * for a patient not assigned to them; 404 `assessment_not_found` / `section_not_found`; 422
 * `note_invalid` / `note_too_long`. Written with the caller's session, so RLS decides last.
 */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['evaluator'])
  const assessmentId = uuidParam(event, 'id')
  const sectionId = uuidParam(event, 'sectionId')
  const body = await readBody(event).catch(() => null)

  const client = await serverSupabaseClient<Database>(event)
  // Read only to tell 403 from 404; every write goes through RLS with the caller's session.
  const admin = serverSupabaseServiceRole<Database>(event)
  const failed = () => createError({ statusCode: 500, statusMessage: 'No se pudo guardar la observación' })

  try {
    return await saveSectionNote({
      async loadAssessment(id) {
        const { data, error } = await admin.from('assessments').select('id, patient_id, test_id').eq('id', id).maybeSingle()
        if (error) throw failed()
        return data?.patient_id ? { ...data, patient_id: data.patient_id } : null
      },
      async loadAssignments(evaluatorId) {
        const { data, error } = await client.from('evaluator_patients').select('evaluator_id, patient_id').eq('evaluator_id', evaluatorId)
        if (error) throw failed()
        return data
      },
      async sectionInTest(testId, id) {
        const { data, error } = await admin.from('test_sections').select('id').eq('test_id', testId).eq('id', id).maybeSingle()
        if (error) throw failed()
        return Boolean(data)
      },
      async upsert(row) {
        const { data, error } = await client.from('section_notes').upsert(row, { onConflict: 'assessment_id,section_id,evaluator_id' })
          .select('note, updated_at').single()
        if (error?.code === '42501') throw new AnswerError(403, 'patient_not_assigned')
        if (error) throw failed()
        return data
      },
      async remove(assessment, section, evaluator) {
        const { error } = await client.from('section_notes').delete()
          .eq('assessment_id', assessment).eq('section_id', section).eq('evaluator_id', evaluator)
        if (error) throw failed()
      },
    }, { assessmentId, sectionId, body, user: { id: userId, role: 'evaluator' } })
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
