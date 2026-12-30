import { requireRole } from '../../utils/requireRole'
import { serverSupabaseClient } from '#supabase/server'
import type { AcceptedConsent, ConsentBody } from '#shared/utils/consent'
import type { Database } from '~~/app/types/database.types'

/** HU002 RF-08 / CA-07: the versions the patient accepted, newest first, with their text. */
export default defineEventHandler(async (event): Promise<{ consents: AcceptedConsent[] }> => {
  const { userId } = await requireRole(event, ['user'])
  const client = await serverSupabaseClient<Database>(event)

  const { data: rows, error } = await client.from('consents').select('id, version, accepted_at')
    .eq('patient_id', userId).order('accepted_at', { ascending: false })
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer tus consentimientos' })

  const versions = rows?.length
    ? (await client.from('consent_versions').select('version, body').in('version', rows.map(row => row.version))).data ?? []
    : []
  const bodies = new Map(versions.map(version => [version.version, version.body as unknown as ConsentBody]))

  return { consents: (rows ?? []).map(row => ({ ...row, body: bodies.get(row.version) ?? null })) }
})
