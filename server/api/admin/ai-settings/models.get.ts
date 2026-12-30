import { loadAiEnv } from '../../../utils/llm/loadKeys'
import { listModels } from '../../../utils/llm/models'
import { requireRole } from '../../../utils/requireRole'

/** HU045 CA-01: the models to choose from for `?provider=` (401/403). */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  return listModels(String(getQuery(event).provider ?? ''), await loadAiEnv(event))
})
