import Anthropic from '@anthropic-ai/sdk'
import { findProvider } from '../../../shared/utils/aiSettings'
import { ENDPOINTS } from './endpoints'
import { request } from './http'

export interface LlmModel { id: string, name: string }

const LISTERS: Record<string, (apiKey: string) => Promise<LlmModel[]>> = {
  async anthropic(apiKey) {
    const models: LlmModel[] = []
    for await (const model of new Anthropic({ apiKey, timeout: 10_000 }).models.list()) models.push({ id: model.id, name: model.display_name })
    return models
  },
  ...Object.fromEntries(Object.entries(ENDPOINTS).map(([provider, { baseUrl }]) => [provider, async (apiKey: string) => {
    const response = await request(fetch, `${baseUrl}/models`, apiKey, { signal: AbortSignal.timeout(10_000) })
    const { data } = await response.json() as { data: Array<{ id: string, name?: string }> }
    // Gemini prefixes its ids with "models/".
    return data.map(model => ({ id: model.id.replace(/^models\//, ''), name: model.name ?? model.id.replace(/^models\//, '') }))
  }])),
}

/** What the provider offers today; without key, or if it does not answer, the catalog. */
export async function listModels(providerId: string, env: Record<string, string | undefined>, listers = LISTERS): Promise<LlmModel[]> {
  const provider = findProvider(providerId)
  if (!provider) return []
  const apiKey = env[provider.keyEnv]
  const live = apiKey ? await listers[provider.id]?.(apiKey).catch(() => []) : []
  return live?.length ? live : [...provider.models]
}
