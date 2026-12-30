import { loadAiEnv, loadKeyHints } from '../../../utils/llm/loadKeys'
import { loadAiSettings } from '../../../utils/llm/loadSettings'
import { readAiSettings } from '../../../utils/llm/settings'
import { requireRole } from '../../../utils/requireRole'

/** HU045 CA-01/CA-03: the configuration, for the superuser (401/403). */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const view = await readAiSettings(() => loadAiSettings(event), await loadAiEnv(event))
  const hints = await loadKeyHints(event)
  return { ...view, providers: view.providers.map(provider => ({ ...provider, keyHint: hints[provider.id] ?? null })) }
})
