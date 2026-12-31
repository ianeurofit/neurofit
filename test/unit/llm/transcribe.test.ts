import { describe, expect, it, vi } from 'vitest'
import { transcribeMessage } from '../../../server/utils/transcription'
import type { TranscriptionDeps } from '../../../server/utils/transcription'
import { createTranscriber } from '../../../server/utils/llm/transcribe'
import { encodeWav, MAX_AUDIO_BYTES } from '../../../shared/utils/audio'
import type { AssessmentStatus } from '../../../shared/types/assessment'

const wav = encodeWav(new Float32Array(1600), 16000)
const google = { provider: 'google', model: 'm1', region: 'global', retentionDays: 30, active: true }

function deps(extra: Partial<TranscriptionDeps> = {}): TranscriptionDeps {
  return {
    loadAssessment: async () => ({ status: 'in_progress' }),
    hasVoiceConsent: async () => true,
    transcriber: async () => async () => ' duermo poco ',
    ...extra,
  }
}
const input = (audio: Uint8Array | undefined = wav, contentType = 'audio/wav') => ({ assessmentId: 'a1', userId: 'p1', audio, contentType, locale: 'es' as const })

describe('transcribeMessage', () => {
  it('HU046 returns the words said', async () => {
    expect(await transcribeMessage(deps(), input())).toEqual({ text: 'duermo poco' })
  })

  it.each([
    ['another type', wav, 'audio/webm'],
    ['6 MB', new Uint8Array(6 * 1024 * 1024), 'audio/wav'],
    ['not a WAV', new Uint8Array(100), 'audio/wav'],
    ['nothing', undefined, 'audio/wav'],
  ])('T-HU046-03 422 for %s', async (_, audio, contentType) => {
    expect(MAX_AUDIO_BYTES).toBeLessThan(6 * 1024 * 1024)
    await expect(transcribeMessage(deps(), { ...input(), audio, contentType })).rejects.toMatchObject({ statusCode: 422 })
  })

  it('T-HU046-04 503 with a provider that takes no audio', async () => {
    const transcriber = async () => createTranscriber({ ...google, provider: 'anthropic' }, { ANTHROPIC_API_KEY: 'k' })

    await expect(transcribeMessage(deps({ transcriber }), input())).rejects.toMatchObject({ statusCode: 503, data: { code: 'voice_unavailable' } })
  })

  it.each([
    [null, 404], ['completed', 409], ['abandoned', 409],
  ] as const)('HU046 %s answers %i', async (status, statusCode) => {
    const loadAssessment = async () => (status ? { status: status as AssessmentStatus } : null)

    await expect(transcribeMessage(deps({ loadAssessment }), input())).rejects.toMatchObject({ statusCode })
  })

  it('HU046 nothing is sent out without the voice consent; silence is no message', async () => {
    const send = vi.fn(async () => '')

    await expect(transcribeMessage(deps({ hasVoiceConsent: async () => false, transcriber: async () => send }), input()))
      .rejects.toMatchObject({ statusCode: 409, data: { code: 'voice_consent_required' } })
    expect(send).not.toHaveBeenCalled()
    await expect(transcribeMessage(deps({ transcriber: async () => send }), input())).rejects.toMatchObject({ statusCode: 422, data: { code: 'no_speech' } })
  })

  it('HU046 sends the audio to the provider as a WAV part', async () => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ choices: [{ message: { content: 'hola' } }] })))

    expect(await createTranscriber(google, { GEMINI_API_KEY: 'k' }, fetcher)(wav, 'es')).toBe('hola')

    const [url, init] = fetcher.mock.calls[0]!
    expect(url).toContain('/chat/completions')
    const parts = JSON.parse(init.body as string).messages[0].content
    expect(parts[1]).toMatchObject({ type: 'input_audio', input_audio: { format: 'wav' } })
  })
})
