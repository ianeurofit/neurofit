import { findProvider } from '../../../shared/utils/aiSettings'

// HU045: the keys typed in the section, on top of the ones of the server's environment.

type Env = Record<string, string | undefined>

export function withStoredKeys(env: Env, stored: Array<{ provider: string, secret: string }>): Env {
  const out = { ...env }
  for (const { provider, secret } of stored) {
    const known = findProvider(provider)
    if (known) out[known.keyEnv] = secret
  }
  return out
}

export function validateApiKey(body: unknown): { provider: string, key: string } | null {
  const { provider, key } = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const value = typeof key === 'string' ? key.trim() : ''
  if (!findProvider(provider) || value.length < 8 || value.length > 500 || /\s/.test(value)) return null
  return { provider: provider as string, key: value }
}
