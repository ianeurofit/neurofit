import { describe, expect, it, vi } from 'vitest'
import { createLlmClient } from '../../../server/utils/llm/client'
import { createMockLlm } from '../../../server/utils/llm/mock'

const settings = { provider: 'anthropic', model: 'claude-opus-5-6', region: 'global', retentionDays: 30, active: true }
const env = { ANTHROPIC_API_KEY: 'test-key' }

describe('createLlmClient', () => {
  it('T-HU045-02 builds the adapter of each configuration', () => {
    const anthropic = vi.fn(() => createMockLlm([]))
    const first = createLlmClient(settings, env, { anthropic })
    const second = createLlmClient({ ...settings, model: 'claude-haiku-5-5' }, env, { anthropic })

    expect(first).not.toBe(second)
    expect(anthropic.mock.calls).toEqual([
      [{ apiKey: 'test-key', model: 'claude-opus-5-6', region: 'global' }],
      [{ apiKey: 'test-key', model: 'claude-haiku-5-5', region: 'global' }],
    ])
  })

  it('T-HU045-06 is unavailable without an active configuration or key', () => {
    for (const [config, variables] of [[null, env], [{ ...settings, active: false }, env], [settings, {}], [{ ...settings, provider: 'nope' }, env]] as const) {
      expect(() => createLlmClient(config, variables)).toThrow('assistant_unavailable')
    }
  })
})
