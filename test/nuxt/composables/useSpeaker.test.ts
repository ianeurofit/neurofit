import { afterEach, describe, expect, it, vi } from 'vitest'

describe('useSpeaker', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('T-HU046-06 reads in the language given, and can be stopped', () => {
    const synth = { speak: vi.fn(), cancel: vi.fn(), getVoices: () => [] }
    vi.stubGlobal('speechSynthesis', synth)
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      lang = ''
      constructor(public text: string) {}
    })
    const speaker = useSpeaker()

    speaker.speak('Hola', 'es')
    expect(synth.speak.mock.calls[0]![0]).toMatchObject({ text: 'Hola', lang: 'es-CO' })
    speaker.speak('Hello', 'en')
    expect(synth.speak.mock.calls[1]![0]).toMatchObject({ lang: 'en-US' })
    speaker.stop()
    expect(synth.cancel).toHaveBeenCalled()
  })
})
