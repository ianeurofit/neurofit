import { requireRole } from '../../../utils/requireRole'
import { VOICE_CONSENT_VERSION } from '#shared/utils/audio'
import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'

/** HU046 RF-06: the patient accepts that their voice goes to the AI provider. */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['user'])
  const client = await serverSupabaseClient<Database>(event)
  const { error } = await client.from('voice_consents').insert({ patient_id: userId, version: VOICE_CONSENT_VERSION })
  // Accepted before: nothing to do.
  if (error && error.code !== '23505') throw createError({ statusCode: 500, statusMessage: 'No se pudo registrar el consentimiento' })

  return { accepted: true }
})
