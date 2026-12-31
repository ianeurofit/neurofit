// HU046: one audio context for the page. The browser only lets it run after a tap, so it is
// created and resumed from the button that starts the conversation.
let shared: AudioContext | undefined

export function audioContext(): AudioContext {
  shared ??= new AudioContext()
  if (shared.state === 'suspended') void shared.resume()
  return shared
}
