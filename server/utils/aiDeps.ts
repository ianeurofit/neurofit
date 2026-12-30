import type { H3Event } from 'h3'
import { withStoredKeys } from './llm/keys'
import { fromRow } from './llm/settings'
import type { Database } from '~~/app/types/database.types'
import { serverSupabaseServiceRole } from '#supabase/server'

// HU045: the Supabase side of the AI configuration. Server only.

/** The configuration in force, read on every call (CA-02). Server only. */
export async function loadAiSettings(event: H3Event) {
  const { data, error } = await serverSupabaseServiceRole<Database>(event).from('ai_settings')
    .select('provider, model, region, retention_days, active').maybeSingle()
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo leer la configuración de IA' })
  return fromRow(data)
}

/** The environment an adapter is built with. Server only: it holds the keys in clear. */
export async function loadAiEnv(event: H3Event) {
  const { data, error } = await serverSupabaseServiceRole<Database>(event).rpc('read_ai_keys')
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer las claves de IA' })
  return withStoredKeys(process.env, data)
}

/** For the section: which providers have a typed key and how each one ends. */
export async function loadKeyHints(event: H3Event): Promise<Record<string, string>> {
  const { data, error } = await serverSupabaseServiceRole<Database>(event).from('ai_provider_keys').select('provider, hint')
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer las claves de IA' })
  return Object.fromEntries(data.map(row => [row.provider, row.hint]))
}
