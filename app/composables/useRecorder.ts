import { AUDIO_RATE, encodeWav, MAX_AUDIO_SECONDS } from '#shared/utils/audio'
import { createVad } from '#shared/utils/vad'

export type RecorderStatus = 'idle' | 'recording' | 'processing' | 'denied' | 'unsupported'

/** Whatever the browser recorded, as a 16 kHz mono WAV. */
async function toWav(recording: Blob): Promise<Blob> {
  const context = new AudioContext()
  try {
    const source = await context.decodeAudioData(await recording.arrayBuffer())
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(source.duration * AUDIO_RATE)), AUDIO_RATE)
    const node = offline.createBufferSource()
    node.buffer = source
    node.connect(offline.destination)
    node.start()
    const mono = await offline.startRendering()
    return new Blob([encodeWav(mono.getChannelData(0), AUDIO_RATE)], { type: 'audio/wav' })
  }
  finally {
    await context.close()
  }
}

/** HU046 RF-02: record with the microphone, at most 90 s, noticing when the person stops. */
export function useRecorder() {
  const status = ref<RecorderStatus>('idle')
  // Kept open between turns, so the browser asks for the microphone only once.
  let stream: MediaStream | null = null
  let recorder: MediaRecorder | null = null
  let chunks: Blob[] = []
  let limit: ReturnType<typeof setTimeout> | undefined
  let meter: ReturnType<typeof setInterval> | undefined
  let source: MediaStreamAudioSourceNode | undefined

  function unwatch() {
    clearTimeout(limit)
    clearInterval(meter)
    source?.disconnect()
  }

  /** Lets go of the microphone. */
  function close() {
    unwatch()
    if (recorder?.state === 'recording') recorder.stop()
    recorder = null
    stream?.getTracks().forEach(track => track.stop())
    stream = null
    if (status.value === 'recording') status.value = 'idle'
  }

  function watchSilence(input: MediaStream, onEnd: () => void, onIdle: () => void) {
    const context = audioContext()
    const analyser = context.createAnalyser()
    source = context.createMediaStreamSource(input)
    source.connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    const hear = createVad()
    meter = setInterval(() => {
      analyser.getFloatTimeDomainData(samples)
      const state = hear(Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length), 100)
      if (state === 'listening') return
      clearInterval(meter)
      if (state === 'end') onEnd()
      else onIdle()
    }, 100)
  }

  /** `onLimit`: the longest recording was reached; the caller finishes it. */
  async function start(onLimit?: () => void, silence?: { onEnd: () => void, onIdle: () => void }): Promise<boolean> {
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices) {
      status.value = 'unsupported'
      return false
    }
    try {
      stream ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      chunks = []
      recorder = new MediaRecorder(stream)
      recorder.ondataavailable = event => chunks.push(event.data)
      recorder.start()
      if (silence) watchSilence(stream, silence.onEnd, silence.onIdle)
    }
    catch {
      close()
      status.value = 'denied'
      return false
    }
    status.value = 'recording'
    if (onLimit) limit = setTimeout(onLimit, MAX_AUDIO_SECONDS * 1000)
    return true
  }

  async function stop(): Promise<Blob | null> {
    const current = recorder
    if (!current || status.value !== 'recording') return null
    status.value = 'processing'
    unwatch()
    await new Promise<void>((resolve) => {
      current.onstop = () => resolve()
      current.stop()
    })
    recorder = null
    try {
      return await toWav(new Blob(chunks, { type: current.mimeType }))
    }
    catch {
      return null
    }
    finally {
      chunks = []
      status.value = 'idle'
    }
  }

  onScopeDispose(close, true)

  return { status, start, stop, close }
}
