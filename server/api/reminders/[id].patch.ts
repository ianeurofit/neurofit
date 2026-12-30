import { requireRole } from '../../utils/requireRole'
import { uuidParam } from '../../utils/testStructure'
import type { Database } from '~~/app/types/database.types'
import { serverSupabaseClient } from '#supabase/server'

/**
 * HU023 CA-04: the patient turns one of their reminders on or off (401/403); 422
 * `invalid_reminder`; 404 `reminder_not_found` for anyone else's (RLS).
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['user'])
  const id = uuidParam(event, 'id')
  const body = await readBody<{ enabled?: unknown } | null>(event)
  if (typeof body?.enabled !== 'boolean') {
    throw createError({ statusCode: 422, statusMessage: 'Recordatorio no válido', data: { code: 'invalid_reminder' } })
  }

  const client = await serverSupabaseClient<Database>(event)
  const { data, error } = await client.from('reminders').update({ enabled: body.enabled })
    .eq('id', id).select('id, enabled').maybeSingle()
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo guardar el recordatorio' })
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Recordatorio no encontrado', data: { code: 'reminder_not_found' } })

  return data
})
