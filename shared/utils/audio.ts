// HU046: the voice goes out as a 16 kHz mono WAV, which the provider takes from any browser.

export const AUDIO_RATE = 16000
export const MAX_AUDIO_SECONDS = 90
/** 90 s are under 3 MB. */
export const MAX_AUDIO_BYTES = 5 * 1024 * 1024
export const VOICE_CONSENT_VERSION = '1.0.0'

/** What is said when the conversation has no reply to read yet. */
export const VOICE_GREETING = {
  es: 'Hola, soy tu asistente de NeuroFit. Cuéntame, ¿cómo te has sentido últimamente?',
  en: 'Hello, I am your NeuroFit assistant. Tell me, how have you been feeling lately?',
}

const text = (bytes: Uint8Array, from: number) => String.fromCharCode(...bytes.slice(from, from + 4))

/** Samples between -1 and 1 as a 16-bit mono WAV. */
export function encodeWav(samples: Float32Array, rate: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(44 + samples.length * 2)
  const view = new DataView(bytes.buffer)
  const write = (at: number, value: string) => [...value].forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0)))

  write(0, 'RIFF')
  view.setUint32(4, bytes.length - 8, true)
  write(8, 'WAVE')
  write(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((sample, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 0x7FFF, true))
  return bytes
}

export function isWav(bytes: Uint8Array) {
  return bytes.length > 44 && text(bytes, 0) === 'RIFF' && text(bytes, 8) === 'WAVE'
}
