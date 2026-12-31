import { describe, expect, it } from 'vitest'
import { aiUrl } from '../../../server/utils/llm/baseUrl'

const url = 'https://generativelanguage.googleapis.com/v1beta/interactions'

describe('aiUrl', () => {
  it('HU037 only a stand-in on this machine replaces Google', () => {
    expect(aiUrl(url, 'http://127.0.0.1:4000')).toBe('http://127.0.0.1:4000/interactions')
    for (const override of [undefined, 'https://evil.example', 'http://127.0.0.1.evil.example:80', 'http://127.0.0.1:4000@evil.example']) {
      expect(aiUrl(url, override)).toBe(url)
    }
    expect(aiUrl('https://api.openai.com/v1', 'http://127.0.0.1:4000')).toBe('https://api.openai.com/v1')
  })
})
