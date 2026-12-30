import { createLlmClient } from '../../../utils/llm/client'
import { loadAiEnv } from '../../../utils/llm/loadKeys'
import { testConnection } from '../../../utils/llm/testConnection'
import { LlmError } from '../../../utils/llm/types'
import { requireRole } from '../../../utils/requireRole'
import { validateAiSettings } from '#shared/utils/aiSettings'

/** HU045 CA-04: tries the configuration of the form before it is saved or activated. */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const check = validateAiSettings(await readBody(event))
  if (!check.ok) throw createError({ statusCode: 422, statusMessage: 'invalid_settings', data: { errors: check.errors } })

  const env = await loadAiEnv(event)
  try {
    return await testConnection(createLlmClient({ ...check.settings, active: true }, env))
  }
  catch (error) {
    if (error instanceof LlmError) return { ok: false, reason: 'missing_key' }
    throw error
  }
})
