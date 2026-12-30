// HU045: which AI provider answers in the conversation, as the superuser configures it.

export interface AiProvider {
  id: string
  name: string
  /** Server environment variable with the API key. The key itself never leaves the server. */
  keyEnv: string
  regions: readonly string[]
  defaultModel: string
  /** What the section offers to choose from. */
  models: ReadonlyArray<{ id: string, name: string }>
}

/** The providers that have an adapter. A new one needs code: its adapter and its variable. */
export const AI_PROVIDERS: readonly AiProvider[] = [
  {
    id: 'anthropic', name: 'Anthropic (Claude)',
    keyEnv: 'ANTHROPIC_API_KEY',
    regions: ['global', 'us'],
    defaultModel: 'claude-opus-5-6',
    models: [
      { id: 'claude-opus-5-6', name: 'Claude Opus 5.6' },
      { id: 'claude-sonnet-5-6', name: 'Claude Sonnet 5.6' },
      { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5' },
      { id: 'claude-fable-5-2', name: 'Claude Fable 5.2' },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    keyEnv: 'OPENAI_API_KEY',
    regions: ['global'],
    defaultModel: 'gpt-6.2-sol',
    models: [
      { id: 'gpt-6.2-sol', name: 'GPT-6.2 Sol' },
      { id: 'gpt-6.3-astra', name: 'GPT-6.3 Astra' },
      { id: 'gpt-6.1-terra', name: 'GPT-6.1 Terra' },
      { id: 'gpt-6-luna', name: 'GPT-6 Luna' },
    ],
  },
  {
    id: 'google',
    name: 'Google (Gemini)',
    keyEnv: 'GEMINI_API_KEY',
    regions: ['global'],
    defaultModel: 'gemini-helium',
    models: [
      { id: 'gemini-helium', name: 'Gemini Helium' },
      { id: 'gemini-4-carbon', name: 'Gemini 4 Carbon' },
      { id: 'gemini-4-neon', name: 'Gemini 4 Neon' },
      { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash' },
    ],
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    keyEnv: 'XAI_API_KEY',
    regions: ['global'],
    defaultModel: 'grok-4.7',
    models: [
      { id: 'grok-4.7', name: 'Grok 4.7' },
      { id: 'grok-4.6', name: 'Grok 4.6' },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    keyEnv: 'DEEPSEEK_API_KEY',
    regions: ['global'],
    defaultModel: 'deepseek-flash',
    models: [
      { id: 'deepseek-flash', name: 'DeepSeek Flash' },
      { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro' },
    ],
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    keyEnv: 'MISTRAL_API_KEY',
    regions: ['global'],
    defaultModel: 'mistral-large-latest',
    models: [
      { id: 'mistral-large-latest', name: 'Mistral Large' },
      { id: 'mistral-medium-latest', name: 'Mistral Medium' },
      { id: 'mistral-small-latest', name: 'Mistral Small' },
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    keyEnv: 'OPENROUTER_API_KEY',
    regions: ['global'],
    defaultModel: 'openai/gpt-6.2-sol',
    models: [
      { id: 'openai/gpt-6.2-sol', name: 'OpenAI GPT-6.2 Sol' },
      { id: '~anthropic/claude-sonnet-latest', name: 'Anthropic Claude Sonnet' },
    ],
  },
]

export const RETENTION_MAX_DAYS = 3650

export interface AiSettings {
  provider: string
  model: string
  region: string
  retentionDays: number
  active: boolean
}

export type AiSettingsCheck =
  | { ok: true, settings: AiSettings }
  | { ok: false, errors: Array<{ field: keyof AiSettings, code: string }> }

export function findProvider(id: unknown): AiProvider | undefined {
  return AI_PROVIDERS.find(provider => provider.id === id)
}

export function validateAiSettings(input: unknown): AiSettingsCheck {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const provider = findProvider(body.provider)
  const model = typeof body.model === 'string' ? body.model.trim() : ''
  const region = typeof body.region === 'string' ? body.region.trim() : ''
  const days = body.retentionDays

  const errors: Array<{ field: keyof AiSettings, code: string }> = []
  if (!provider) errors.push({ field: 'provider', code: 'unknown_provider' })
  if (!model || model.length > 100) errors.push({ field: 'model', code: 'invalid_model' })
  if (!region || (provider && !provider.regions.includes(region))) errors.push({ field: 'region', code: 'invalid_region' })
  if (!Number.isInteger(days) || (days as number) < 0 || (days as number) > RETENTION_MAX_DAYS) errors.push({ field: 'retentionDays', code: 'invalid_retention' })
  if (typeof body.active !== 'boolean') errors.push({ field: 'active', code: 'invalid_active' })
  if (errors.length) return { ok: false, errors }

  return { ok: true, settings: { provider: provider!.id, model, region, retentionDays: days as number, active: body.active as boolean } }
}

/** CA-07: what the privacy policy shows. */
export function publicAiInfo(settings: AiSettings | null): { provider: string, retentionDays: number } | null {
  const provider = settings?.active ? findProvider(settings.provider) : undefined
  return provider ? { provider: provider.name, retentionDays: settings!.retentionDays } : null
}
