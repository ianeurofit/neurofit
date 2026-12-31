import { findProvider } from '../../../shared/utils/aiSettings'
import type { AiSettings } from '../../../shared/utils/aiSettings'
import type { Locale } from '../../../shared/types/assessment'
import { aiUrl } from './baseUrl'
import { ENDPOINTS } from './endpoints'
import { request } from './http'
import type { Fetcher } from './http'
import { LlmError } from './types'

// HU046: speech to text with the configured provider. Only those whose audio input was checked
// in their documentation; with the others the patient writes.

const AUDIO_PROVIDERS = ['google']

const PROMPTS: Record<Locale, string> = {
  es: 'Transcribe este audio en español. Responde solo con las palabras dichas, sin comentarios. Si no hay voz, responde vacío.',
  en: 'Transcribe this audio in English. Reply only with the words said, no comments. If there is no speech, reply with nothing.',
}

export type Transcriber = (audio: Uint8Array, locale: Locale) => Promise<string>

export function takesAudio(settings: AiSettings | null, env: Record<string, string | undefined>) {
  const provider = settings?.active ? findProvider(settings.provider) : undefined
  return Boolean(provider && AUDIO_PROVIDERS.includes(provider.id) && env[provider.keyEnv])
}

export function createTranscriber(settings: AiSettings | null, env: Record<string, string | undefined>, fetcher: Fetcher = fetch): Transcriber {
  if (!settings || !takesAudio(settings, env)) throw new LlmError('voice_unavailable')
  const apiKey = env[findProvider(settings.provider)!.keyEnv]!

  return async (audio, locale) => {
    const response = await request(fetcher, `${aiUrl(ENDPOINTS[settings.provider]!.baseUrl)}/chat/completions`, apiKey, {
      method: 'POST',
      body: JSON.stringify({
        model: settings.model,
        messages: [{ role: 'user', content: [
          { type: 'text', text: PROMPTS[locale] },
          { type: 'input_audio', input_audio: { data: Buffer.from(audio).toString('base64'), format: 'wav' } },
        ] }],
      }),
    })
    const body = await response.json() as { choices?: Array<{ message?: { content?: string | null } }> }
    return body.choices?.[0]?.message?.content ?? ''
  }
}
