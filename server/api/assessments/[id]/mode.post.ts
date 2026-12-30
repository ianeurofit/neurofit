import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { switchMode } from '../../../utils/assessmentMode'
import { AnswerError } from '../../../utils/answers'
import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { AssessmentStatus } from '#shared/types/assessment'

/**
 * HU018 RF-05: `{ mode: 'mixed' }`. The owner or the assigned evaluator (401/403); 404 when not
 * visible; 409 `assessment_closed`; 422 `invalid_mode`.
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['user', 'evaluator'])
  const id = uuidParam(event, 'id')
  const client = await serverSupabaseClient<Database>(event)
  const body = await readBody(event).catch(() => null)

  try {
    return await switchMode({
      async load(assessmentId) {
        const { data } = await client.from('assessments').select('status').eq('id', assessmentId).maybeSingle()
        return data && { status: data.status as AssessmentStatus }
      },
      async update(assessmentId, mode) {
        const { error } = await client.from('assessments').update({ mode }).eq('id', assessmentId)
        if (error) throw createError({ statusCode: error.code === '42501' ? 403 : 500, statusMessage: 'No se pudo cambiar de modo' })
      },
    }, id, body)
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
