import { describe, expect, it, vi } from 'vitest'
import { readAiSettings, saveAiSettings } from '../../../server/utils/llm/settings'

const row = { provider: 'anthropic', model: 'claude-opus-5-6', region: 'global', retentionDays: 30, active: false }

describe('AI settings handlers', () => {
  it('T-HU045-03 says the key is defined without ever returning it', async () => {
    const view = await readAiSettings(async () => row, { ANTHROPIC_API_KEY: 'sk-secret-value' })

    expect(view).toMatchObject({ settings: row, hasKey: true, providers: expect.arrayContaining([expect.objectContaining({ id: 'anthropic', hasKey: true })]) })
    expect(JSON.stringify(view)).not.toContain('sk-secret-value')
  })

  it('does not save an invalid configuration, nor activate one without key', async () => {
    const save = vi.fn(async () => {})

    await expect(saveAiSettings(save, { ...row, model: '' }, {})).rejects.toMatchObject({ statusCode: 422, message: 'invalid_settings' })
    await expect(saveAiSettings(save, { ...row, active: true }, {})).rejects.toMatchObject({ statusCode: 422, message: 'missing_key' })
    expect(save).not.toHaveBeenCalled()
    expect(await saveAiSettings(save, row, {})).toMatchObject({ settings: row, hasKey: false })
    expect(save).toHaveBeenCalledWith(row)
  })
})
