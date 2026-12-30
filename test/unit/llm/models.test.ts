import { describe, expect, it, vi } from 'vitest'
import { listModels } from '../../../server/utils/llm/models'

describe('models of a provider', () => {
  it('asks the provider when the key is defined, and falls back to the catalog', async () => {
    const live = [{ id: 'claude-new', name: 'Claude New' }]
    const anthropic = vi.fn(async () => live)

    expect(await listModels('anthropic', { ANTHROPIC_API_KEY: 'k' }, { anthropic })).toEqual(live)
    expect(anthropic).toHaveBeenCalledWith('k')
    expect((await listModels('anthropic', {}, { anthropic })).map(model => model.id)).toContain('claude-opus-5-6')
    anthropic.mockRejectedValueOnce(new Error('down'))
    expect((await listModels('anthropic', { ANTHROPIC_API_KEY: 'k' }, { anthropic })).length).toBeGreaterThan(1)
    expect(await listModels('nope', {}, { anthropic })).toEqual([])
  })
})
