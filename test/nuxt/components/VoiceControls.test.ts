import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import VoiceControls from '~/components/assessment/VoiceControls.vue'

const mic = vi.hoisted(() => ({
  onEnd: () => {},
  start: vi.fn(),
  close: vi.fn(),
  say: vi.fn(async (_url: string, _fallback: string, _locale: string) => true),
}))

mockNuxtImport('useRecorder', () => () => {
  const status = ref('idle')
  return {
    status,
    start: async (_limit: () => void, silence: { onEnd: () => void }) => {
      mic.start()
      mic.onEnd = silence.onEnd
      status.value = 'recording'
      return true
    },
    stop: async () => new Blob(['RIFF'], { type: 'audio/wav' }),
    close: mic.close,
  }
})
mockNuxtImport('useSpeaker', () => () => ({ say: mic.say, stop: () => {}, speaking: ref(false) }))

const ID = 'a0000000-0000-0000-0000-000000000046'
let accepted = true
registerEndpoint('/api/consents/voice', () => ({ accepted, available: true }))
registerEndpoint(`/api/assessments/${ID}/conversation/transcriptions`, { method: 'POST', handler: () => ({ text: 'duermo poco' }) })

const send = vi.fn(async (_text: string) => true)

async function mount() {
  clearNuxtData()
  const wrapper = await mountSuspended(VoiceControls, { props: { assessmentId: ID, reply: '¿Cómo duermes?', send } })
  await flushPromises()
  return wrapper
}

describe('AssessmentVoiceControls', () => {
  beforeEach(() => {
    accepted = true
    vi.clearAllMocks()
  })

  it('T-HU046-05 talks, listens, sends by itself when the person stops, and listens again', async () => {
    const wrapper = await mount()

    await wrapper.find('[data-test="start-voice"]').trigger('click')
    await flushPromises()
    expect(mic.say.mock.calls[0]![1]).toBe('¿Cómo duermes?')
    expect(mic.start).toHaveBeenCalledTimes(1)

    mic.onEnd()
    await vi.waitFor(() => expect(mic.start).toHaveBeenCalledTimes(2))
    expect(send).toHaveBeenCalledWith('duermo poco')
    expect(mic.say).toHaveBeenCalledTimes(2)
  })

  it('HU046 ending the conversation lets go of the microphone', async () => {
    const wrapper = await mount()
    await wrapper.find('[data-test="start-voice"]').trigger('click')
    await flushPromises()

    await wrapper.find('[data-test="end-voice"]').trigger('click')
    mic.onEnd()
    await flushPromises()

    expect(mic.close).toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
    expect(wrapper.find('[data-test="start-voice"]').exists()).toBe(true)
  })

  it('T-HU046-07 does not record before the voice consent', async () => {
    accepted = false
    const wrapper = await mount()

    expect(wrapper.find('[data-test="start-voice"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="voice-consent"]').exists()).toBe(true)
    expect(mic.start).not.toHaveBeenCalled()
  })
})
