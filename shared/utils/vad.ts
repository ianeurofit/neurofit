// HU046: when has the person finished speaking. Fed with the volume of each slice of audio.

export type VadState = 'listening' | 'end' | 'idle'

/** `silenceMs` is generous: older people pause in the middle of a sentence. */
export function createVad({ silenceMs = 1800, idleMs = 20000, calibrateMs = 300, speechMs = 200 } = {}) {
  let elapsed = 0
  let floor = 0
  let slices = 0
  let spoken = 0
  let quiet = 0

  return (level: number, ms: number): VadState => {
    elapsed += ms
    // The first moments tell how noisy the room is.
    if (elapsed <= calibrateMs) {
      floor += (level - floor) / ++slices
      return 'listening'
    }
    // Bounded: a person who speaks at once must not set the bar at their own voice.
    const threshold = Math.min(0.06, Math.max(0.015, floor * 3))
    if (level > threshold) {
      spoken += ms
      quiet = 0
      return 'listening'
    }
    quiet += ms
    if (spoken >= speechMs) return quiet >= silenceMs ? 'end' : 'listening'
    return elapsed >= idleMs ? 'idle' : 'listening'
  }
}
