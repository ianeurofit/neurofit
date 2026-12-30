import { describe, expect, it } from 'vitest'
import { publicAiInfo, validateAiSettings } from '../../../shared/utils/aiSettings'

const settings = { provider: 'anthropic', model: 'claude-opus-5-6', region: 'global', retentionDays: 30, active: true }

describe('AI settings', () => {
  it('T-HU045-01 rejects an unknown provider, an empty model and a negative retention', () => {
    const result = validateAiSettings({ ...settings, provider: 'nope', model: '  ', retentionDays: -1 })

    expect(result.ok).toBe(false)
    expect(result.ok ? [] : result.errors.map(error => error.field)).toEqual(['provider', 'model', 'retentionDays'])
  })

  it('accepts a valid configuration, trimmed, and only regions the provider has', () => {
    expect(validateAiSettings({ ...settings, model: ' claude-opus-5-6 ', extra: 1 })).toEqual({ ok: true, settings })
    expect(validateAiSettings({ ...settings, region: 'mars' }).ok).toBe(false)
    expect(validateAiSettings(null).ok).toBe(false)
  })

  it('T-HU045-08 tells the public only the provider and the retention', () => {
    expect(publicAiInfo(settings)).toEqual({ provider: 'Anthropic (Claude)', retentionDays: 30 })
    expect(publicAiInfo({ ...settings, active: false })).toBeNull()
    expect(publicAiInfo(null)).toBeNull()
  })
})
