import { requireRole } from '../../../../utils/requireRole'
import { uuidParam } from '../../../../utils/testStructure'
import { threadMessages } from '../../../../utils/conversationDeps'
import { loadAiEnv, loadAiSettings } from '../../../../utils/aiDeps'
import { createSpeaker } from '../../../../utils/llm/speak'
import { LlmError } from '../../../../utils/llm/types'
import { VOICE_GREETING } from '#shared/utils/audio'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'

/**
 * HU046 RF-05: the last reply of the assistant as audio (`?locale=es|en`). It takes no text from
 * the caller and keeps nothing. Only the patient (401/403); 404; 503 `voice_unavailable`.
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['user'])
  const id = uuidParam(event, 'id')
  const client = await serverSupabaseClient<Database>(event)
  const { data: assessment } = await client.from('assessments').select('id').eq('id', id).maybeSingle()
  if (!assessment) throw createError({ statusCode: 404, statusMessage: 'assessment_not_found', data: { code: 'assessment_not_found' } })

  const admin = serverSupabaseServiceRole<Database>(event)
  const { data: conversation } = await admin.from('conversations').select('id').eq('assessment_id', id).maybeSingle()
  const messages = conversation ? await threadMessages(event, conversation.id) : []
  const locale = getQuery(event).locale === 'en' ? 'en' : 'es'
  const text = messages.findLast(message => message.role === 'assistant')?.content ?? VOICE_GREETING[locale]

  try {
    const speak = createSpeaker(await loadAiSettings(event), await loadAiEnv(event))
    const audio = await speak(text, locale)
    setHeader(event, 'content-type', 'audio/wav')
    setHeader(event, 'cache-control', 'private, no-store')
    return Buffer.from(audio)
  }
  catch (error) {
    if (error instanceof LlmError) throw createError({ statusCode: 503, statusMessage: error.code, data: { code: error.code } })
    throw error
  }
})
