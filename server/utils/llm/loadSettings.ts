import type { H3Event } from 'h3'
import { fromRow } from './settings'
import type { Database } from '~~/app/types/database.types'
import { serverSupabaseServiceRole } from '#supabase/server'

/** The configuration in force, read on every call (CA-02). Server only. */
export async function loadAiSettings(event: H3Event) {
  const { data, error } = await serverSupabaseServiceRole<Database>(event).from('ai_settings')
    .select('provider, model, region, retention_days, active').maybeSingle()
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo leer la configuración de IA' })
  return fromRow(data)
}
