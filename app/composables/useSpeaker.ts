/**
 * HU046 RF-05: reads a reply aloud, with the voice the server makes and, if that fails, with the
 * voice of the browser.
 */
export function useSpeaker() {
  const speaking = ref(false)
  const supported = () => typeof speechSynthesis !== 'undefined'
  let done: ((heard: boolean) => void) | undefined
  let source: AudioBufferSourceNode | undefined
  let turn = 0

  function finish(heard: boolean) {
    speaking.value = false
    done?.(heard)
    done = undefined
  }

  function stop() {
    turn++
    source?.stop()
    source = undefined
    if (supported()) speechSynthesis.cancel()
    finish(true)
  }

  /** The voice of the browser. Resolves false when nothing could be heard. */
  function speak(text: string, locale: string): Promise<boolean> {
    if (!supported() || !text) return Promise.resolve(false)
    stop()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = locale === 'en' ? 'en-US' : 'es-CO'
    const voice = speechSynthesis.getVoices().find(item => item.lang.toLowerCase().startsWith(utterance.lang.slice(0, 2)))
    if (voice) utterance.voice = voice
    utterance.rate = 0.95
    return new Promise((resolve) => {
      // A browser without voices may never answer.
      const giveUp = setTimeout(() => finish(false), 5000 + text.length * 120)
      done = (heard) => {
        clearTimeout(giveUp)
        resolve(heard)
      }
      utterance.onend = () => finish(true)
      utterance.onerror = () => finish(false)
      speaking.value = true
      speechSynthesis.speak(utterance)
    })
  }

  /** Resolves when it has been said, or interrupted. */
  async function say(url: string, fallback: string, locale: string): Promise<boolean> {
    stop()
    const current = turn
    speaking.value = true
    try {
      const bytes = await $fetch<ArrayBuffer>(url, { method: 'POST', query: { locale }, responseType: 'arrayBuffer' })
      const context = audioContext()
      const buffer = await context.decodeAudioData(bytes)
      if (current !== turn) return true
      return await new Promise((resolve) => {
        done = resolve
        source = context.createBufferSource()
        source.buffer = buffer
        source.connect(context.destination)
        source.onended = () => {
          if (current === turn) finish(true)
        }
        speaking.value = true
        source.start()
      })
    }
    catch {
      return current === turn ? speak(fallback, locale) : true
    }
  }

  onScopeDispose(stop, true)

  return { say, speak, stop, speaking }
}
