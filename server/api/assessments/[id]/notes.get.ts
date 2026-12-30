import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { SectionNote } from '#shared/types/assessment'

/**
 * HU012 RF-05: the section notes of the signed-in evaluator for an assessment, to resume
 * (CA-06). Never for a patient (403 by role; RLS also returns no row to `user`).
 */
export default defineEventHandler(async (event): Promise<{ notes: SectionNote[] }> => {
  const { userId } = await requireRole(event, ['evaluator'])
  const id = uuidParam(event, 'id')

  const client = await serverSupabaseClient<Database>(event)
  const { data, error } = await client.from('section_notes').select('section_id, note, updated_at')
    .eq('assessment_id', id).eq('evaluator_id', userId)
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer las observaciones' })

  return { notes: data.map(row => ({ sectionId: row.section_id, note: row.note, updatedAt: row.updated_at })) }
})
