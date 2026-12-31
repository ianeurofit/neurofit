import { requireRole } from '../../../utils/requireRole'
import { loadAiEnv, loadAiSettings } from '../../../utils/aiDeps'
import { takesAudio } from '../../../utils/llm/transcribe'
import { VOICE_CONSENT_VERSION } from '#shared/utils/audio'
import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'

/** HU046: whether the patient accepted the voice consent in force, and whether voice works. */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['user'])
  const client = await serverSupabaseClient<Database>(event)
  const { data, error } = await client.from('voice_consents').select('id').eq('patient_id', userId).eq('version', VOICE_CONSENT_VERSION).maybeSingle()
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo leer el consentimiento' })

  const available = await Promise.all([loadAiSettings(event), loadAiEnv(event)])
    .then(([settings, env]) => takesAudio(settings, env))
    .catch(() => false)

  return { accepted: Boolean(data), available }
})
