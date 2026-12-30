import { AI_PROVIDERS, validateAiSettings } from '../../../shared/utils/aiSettings'
import type { AiSettings } from '../../../shared/utils/aiSettings'
import { AnswerError } from '../answers'

type Env = Record<string, string | undefined>

/** RF-03: the configuration with whether each key is defined; never the key. */
export function toView(settings: AiSettings | null, env: Env) {
  const providers = AI_PROVIDERS.map(provider => ({ ...provider, hasKey: Boolean(env[provider.keyEnv]) }))
  const current = providers.find(provider => provider.id === settings?.provider) ?? providers[0]!
  return { settings, hasKey: current.hasKey, providers }
}

export async function readAiSettings(load: () => Promise<AiSettings | null>, env: Env) {
  return toView(await load(), env)
}

export async function saveAiSettings(save: (settings: AiSettings) => Promise<void>, body: unknown, env: Env) {
  const check = validateAiSettings(body)
  if (!check.ok) throw new AnswerError(422, 'invalid_settings')
  const view = toView(check.settings, env)
  if (check.settings.active && !view.hasKey) throw new AnswerError(422, 'missing_key')

  await save(check.settings)
  return view
}

interface Row { provider: string, model: string, region: string, retention_days: number, active: boolean }

export function fromRow(row: Row | null): AiSettings | null {
  return row && { provider: row.provider, model: row.model, region: row.region, retentionDays: row.retention_days, active: row.active }
}
