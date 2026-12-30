import type { H3Event } from 'h3'
import { serverSupabaseClient } from '#supabase/server'
import { currentConsentVersion } from '#shared/utils/consent'
import type { ConsentBody, ConsentVersion } from '#shared/utils/consent'
import type { Database } from '~~/app/types/database.types'

/** HU002: the version of the consent in force, read with the caller's session (RLS). */
export async function loadCurrentConsent(event: H3Event): Promise<ConsentVersion | null> {
  const client = await serverSupabaseClient<Database>(event)
  const { data, error } = await client.from('consent_versions').select('version, body, published_at')

  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo leer el consentimiento' })
  const current = currentConsentVersion(data ?? [])
  return current ? { ...current, body: current.body as unknown as ConsentBody } : null
}

export function consentError(statusCode: number, code: string, statusMessage: string): never {
  throw createError({ statusCode, statusMessage, data: { code } })
}
