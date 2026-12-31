import { findProvider } from '../../../shared/utils/aiSettings'
import type { AiSettings } from '../../../shared/utils/aiSettings'
import { createAnthropicClient } from './anthropic'
import { aiUrl } from './baseUrl'
import type { ProviderConfig } from './anthropic'
import { createChatCompletionsClient } from './chatCompletions'
import { ENDPOINTS } from './endpoints'
import { createResponsesClient } from './responses'
import { LlmError } from './types'
import type { LlmClient } from './types'

const ADAPTERS: Record<string, (config: ProviderConfig) => LlmClient> = {
  anthropic: createAnthropicClient,
  ...Object.fromEntries(Object.entries(ENDPOINTS).map(([provider, { baseUrl, format }]) => {
    const create = format === 'responses' ? createResponsesClient : createChatCompletionsClient
    return [provider, (config: ProviderConfig) => create({ ...config, provider, baseUrl: aiUrl(baseUrl) })]
  })),
}

/**
 * RF-02 / RF-06: the adapter of the configured provider. Built on every turn, so a change
 * applies without deploying; without an active configuration or key, `assistant_unavailable`.
 */
export function createLlmClient(settings: AiSettings | null, env: Record<string, string | undefined>, adapters = ADAPTERS): LlmClient {
  const provider = settings?.active ? findProvider(settings.provider) : undefined
  const adapter = provider && adapters[provider.id]
  const apiKey = provider && env[provider.keyEnv]
  if (!settings || !adapter || !apiKey) throw new LlmError('assistant_unavailable')

  return adapter({ apiKey, model: settings.model, region: settings.region })
}
