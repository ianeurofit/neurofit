import type { AiSettings } from '../../../shared/utils/aiSettings'
import type { Locale } from '../../../shared/types/assessment'
import { findProvider } from '../../../shared/utils/aiSettings'
import { aiUrl } from './baseUrl'
import type { Fetcher } from './http'
import { takesAudio } from './transcribe'
import { LlmError } from './types'

// HU046: the voice of the assistant, made by the configured provider (Google, Interactions API,
// checked 2026-12-30).

const SPEECH_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const MODEL = 'gemini-3.8-flash-lite-tts'
const VOICE = 'Sulafat'
const STYLES: Record<Locale, string> = {
  es: 'Warm, calm female voice speaking Mexican Spanish with a Mexican accent, natural, clear and slightly slow.',
  en: 'Warm, calm female voice, natural, clear and slightly slow.',
}

interface Interaction { steps?: Array<{ content?: Array<{ type?: string, data?: string }> }> }

export type Speaker = (text: string, locale: Locale) => Promise<Uint8Array<ArrayBuffer>>

/** Marks of the chat are not to be read aloud. */
export const spokenText = (text: string) => text.replace(/\[[^\]]*\]|[*_#`]/g, '').trim().slice(0, 1500)

export function createSpeaker(settings: AiSettings | null, env: Record<string, string | undefined>, fetcher: Fetcher = fetch): Speaker {
  if (!settings || !takesAudio(settings, env)) throw new LlmError('voice_unavailable')
  const apiKey = env[findProvider(settings.provider)!.keyEnv]!

  return async (text, locale) => {
    const response = await fetcher(aiUrl(SPEECH_URL), {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        input: [{ type: 'user_input', content: [{ type: 'text', text: spokenText(text), annotations: [{ type: 'speech_metadata', style: STYLES[locale] }] }] }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: VOICE }] },
      }),
    }).catch(() => {
      throw new LlmError('unreachable')
    })
    if (!response.ok) throw new LlmError(response.status === 429 ? 'rate_limited' : 'provider_error')

    const body = await response.json() as Interaction
    const data = body.steps?.flatMap(step => step.content ?? []).find(part => part.type === 'audio')?.data
    if (!data) throw new LlmError('provider_error')
    return new Uint8Array(Buffer.from(data, 'base64'))
  }
}
