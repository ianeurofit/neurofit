import { describe, expect, it } from 'vitest'
import { createVad } from '../../shared/utils/vad'

const feed = (hear: ReturnType<typeof createVad>, level: number, ms: number) => {
  let state = 'listening'
  for (let t = 0; t < ms && state === 'listening'; t += 100) state = hear(level, 100)
  return state
}

describe('createVad', () => {
  it('T-HU046-08 ends after the person speaks and then goes quiet', () => {
    const hear = createVad()
    feed(hear, 0.002, 300)

    expect(feed(hear, 0.1, 2000)).toBe('listening')
    expect(feed(hear, 0.002, 1000)).toBe('listening')
    // A pause in the middle of a sentence does not cut it.
    expect(feed(hear, 0.1, 500)).toBe('listening')
    expect(feed(hear, 0.002, 2000)).toBe('end')
  })

  it('T-HU046-08 says so when nothing is heard', () => {
    expect(feed(createVad(), 0.002, 30000)).toBe('idle')
  })
})
