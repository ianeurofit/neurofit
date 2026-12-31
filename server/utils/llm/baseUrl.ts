// HU037: the end-to-end run points Google to a stand-in on this same machine. Any other
// address is ignored, so a variable cannot send conversations anywhere.

const GOOGLE = 'https://generativelanguage.googleapis.com/v1beta'

export function aiUrl(url: string, override = process.env.NEUROFIT_AI_BASE_URL): string {
  if (!override || !url.startsWith(GOOGLE) || !/^http:\/\/127\.0\.0\.1:\d+$/.test(override)) return url
  return override + url.slice(GOOGLE.length)
}
