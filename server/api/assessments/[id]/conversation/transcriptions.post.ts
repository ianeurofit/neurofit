import { requireRole } from '../../../../utils/requireRole'
import { uuidParam } from '../../../../utils/testStructure'
import { transcribeMessage } from '../../../../utils/transcription'
import { loadAiEnv, loadAiSettings } from '../../../../utils/aiDeps'
import { createTranscriber } from '../../../../utils/llm/transcribe'
import { AnswerError } from '../../../../utils/answers'
import { MAX_AUDIO_BYTES, VOICE_CONSENT_VERSION } from '#shared/utils/audio'
import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { AssessmentStatus } from '#shared/types/assessment'

/**
 * HU046 RF-03: the body is the recording (`audio/wav`, `?locale=es|en`); it answers the words
 * and keeps nothing. Only the patient (401/403); 404; 409 closed, abandoned or
 * `voice_consent_required`; 422 `invalid_audio` / `no_speech`; 503 `voice_unavailable`.
 */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['user'])
  const assessmentId = uuidParam(event, 'id')
  const client = await serverSupabaseClient<Database>(event)

  // Refused before reading it.
  if (Number(getRequestHeader(event, 'content-length') ?? 0) > MAX_AUDIO_BYTES) {
    throw createError({ statusCode: 422, statusMessage: 'invalid_audio', data: { code: 'invalid_audio' } })
  }

  try {
    return await transcribeMessage({
      async loadAssessment(id) {
        const { data } = await client.from('assessments').select('status').eq('id', id).maybeSingle()
        return data && { status: data.status as AssessmentStatus }
      },
      async hasVoiceConsent(patientId) {
        const { data } = await client.from('voice_consents').select('id').eq('patient_id', patientId).eq('version', VOICE_CONSENT_VERSION).maybeSingle()
        return Boolean(data)
      },
      transcriber: async () => createTranscriber(await loadAiSettings(event), await loadAiEnv(event)),
    }, {
      assessmentId,
      userId,
      audio: await readRawBody(event, false),
      contentType: getRequestHeader(event, 'content-type') ?? '',
      locale: getQuery(event).locale === 'en' ? 'en' : 'es',
    })
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
