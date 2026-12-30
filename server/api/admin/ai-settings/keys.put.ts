import { validateApiKey } from '../../../utils/llm/keys'
import { requireRole } from '../../../utils/requireRole'
import type { Database } from '~~/app/types/database.types'
import { serverSupabaseClient } from '#supabase/server'

/** HU045 CA-03: stores the key of a provider, encrypted. It is never sent back (401/403; 422). */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const input = validateApiKey(await readBody(event))
  if (!input) throw createError({ statusCode: 422, statusMessage: 'invalid_key_format' })

  // With the superuser's session: the database checks the role again and audits who did it.
  const client = await serverSupabaseClient<Database>(event)
  const { error } = await client.rpc('set_ai_key', { p_provider: input.provider, p_secret: input.key })
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo guardar la clave' })
  return { ok: true }
})
