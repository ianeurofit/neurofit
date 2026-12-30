import type { Locale, LocalizedText } from '../types/assessment'

/** HU002 RF-06: the text in the active language, falling back to Spanish (decision D-2). */
export function localize(text: LocalizedText | null | undefined, locale: Locale): string {
  if (!text) return ''
  const value = locale === 'en' ? text.en?.trim() : ''
  return value || text.es
}
