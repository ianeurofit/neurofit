import { describe, expect, it } from 'vitest'
import { validateApiKey, withStoredKeys } from '../../../server/utils/llm/keys'

describe('keys typed in the section', () => {
  it('uses the stored key over the server variable, keeping the others', () => {
    const env = withStoredKeys({ ANTHROPIC_API_KEY: 'server', OPENAI_API_KEY: 'other' }, [{ provider: 'anthropic', secret: 'typed' }, { provider: 'gone', secret: 'x' }])

    expect(env).toEqual({ ANTHROPIC_API_KEY: 'typed', OPENAI_API_KEY: 'other' })
  })

  it('accepts one trimmed key of a known provider, without spaces inside', () => {
    expect(validateApiKey({ provider: 'openai', key: ' sk-abc12345 ' })).toEqual({ provider: 'openai', key: 'sk-abc12345' })
    for (const body of [null, { provider: 'nope', key: 'sk-abc12345' }, { provider: 'openai', key: 'short' }, { provider: 'openai', key: 'sk abc 12345' }]) {
      expect(validateApiKey(body)).toBeNull()
    }
  })
})
