import { requireRole } from '../../../utils/requireRole'
import { findProvider } from '#shared/utils/aiSettings'
import type { Database } from '~~/app/types/database.types'
import { serverSupabaseClient } from '#supabase/server'

/** HU045: removes the stored key of `?provider=` (401/403/404). */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const provider = findProvider(getQuery(event).provider)
  if (!provider) throw createError({ statusCode: 404, statusMessage: 'Proveedor desconocido' })

  const client = await serverSupabaseClient<Database>(event)
  const { error } = await client.rpc('delete_ai_key', { p_provider: provider.id })
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo quitar la clave' })
  return { ok: true }
})
