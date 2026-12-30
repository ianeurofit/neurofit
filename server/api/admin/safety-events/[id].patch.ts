import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { AnswerError } from '../../../utils/answers'
import { reviewSafetyEvent } from '../../../utils/safetyEvents'
import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'

/**
 * HU019 CA-02: marks an alert as reviewed, body `{ reviewed: true }`. The assigned evaluator or
 * a superuser (401/403), with their session, so RLS and the audit apply; 404, 422.
 */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['evaluator', 'superuser'])
  const id = uuidParam(event, 'id')
  const client = await serverSupabaseClient<Database>(event)

  try {
    return await reviewSafetyEvent({
      async markReviewed(eventId, reviewerId, at) {
        const { data, error } = await client.from('safety_events').update({ reviewed_by: reviewerId, reviewed_at: at })
          .eq('id', eventId).select('id')
        if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo marcar la alerta' })
        return data.length > 0
      },
    }, id, await readBody(event).catch(() => null), userId)
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
