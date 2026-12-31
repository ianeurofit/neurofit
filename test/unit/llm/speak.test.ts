import { describe, expect, it, vi } from 'vitest'
import { createSpeaker, spokenText } from '../../../server/utils/llm/speak'

const google = { provider: 'google', model: 'm1', region: 'global', retentionDays: 30, active: true }

describe('createSpeaker', () => {
  it('T-HU046-09 asks Google for the audio of the reply', async () => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ steps: [{ content: [{ type: 'audio', data: Buffer.from('RIFF').toString('base64') }] }] })))

    const audio = await createSpeaker(google, { GEMINI_API_KEY: 'k' }, fetcher)('**Hola**', 'es')

    expect(Buffer.from(audio).toString()).toBe('RIFF')
    const [url, init] = fetcher.mock.calls[0]!
    expect(url).toContain('/interactions')
    expect(init.headers).toMatchObject({ 'x-goog-api-key': 'k' })
    const body = JSON.parse(init.body as string)
    expect(body.input[0].content[0].text).toBe('Hola')
    expect(body.input[0].content[0].annotations[0].style).toContain('Mexican')
  })

  it('T-HU046-09 another provider has no voice', () => {
    expect(() => createSpeaker({ ...google, provider: 'anthropic' }, { ANTHROPIC_API_KEY: 'k' })).toThrow('voice_unavailable')
  })

  it('HU046 marks are not read aloud', () => {
    expect(spokenText('[confirmar] ¿*Correcto*?')).toBe('¿Correcto?')
  })
})
