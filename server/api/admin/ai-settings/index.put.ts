import { AnswerError } from '../../../utils/answers'
import { loadAiEnv } from '../../../utils/llm/loadKeys'
import { saveAiSettings } from '../../../utils/llm/settings'
import { requireRole } from '../../../utils/requireRole'
import type { Database } from '~~/app/types/database.types'
import { serverSupabaseClient } from '#supabase/server'

/** HU045: saves the configuration (401/403; 422 `invalid_settings` or `missing_key`). */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['superuser'])
  // With the superuser's own session, so the audit records who made the change.
  const client = await serverSupabaseClient<Database>(event)

  try {
    return await saveAiSettings(async ({ retentionDays, ...settings }) => {
      const { error } = await client.from('ai_settings')
        .upsert({ ...settings, retention_days: retentionDays, updated_by: userId, singleton: true }, { onConflict: 'singleton' })
      if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo guardar la configuración de IA' })
    }, await readBody(event), await loadAiEnv(event))
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
