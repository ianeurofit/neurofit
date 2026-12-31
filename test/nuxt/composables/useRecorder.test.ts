import { afterEach, describe, expect, it, vi } from 'vitest'

describe('useRecorder', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('T-HU046-02 without permission for the microphone it says so and records nothing', async () => {
    vi.stubGlobal('MediaRecorder', vi.fn())
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => {
      throw new DOMException('no', 'NotAllowedError')
    } } })
    const recorder = useRecorder()

    expect(await recorder.start()).toBe(false)
    expect(recorder.status.value).toBe('denied')
    expect(await recorder.stop()).toBeNull()
  })
})
