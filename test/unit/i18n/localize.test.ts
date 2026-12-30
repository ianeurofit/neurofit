import { describe, expect, it } from 'vitest'
import { localize } from '../../../shared/utils/i18n'

describe('localize', () => {
  it('T-HU002-06 falls back to Spanish when the English text is missing', () => {
    expect(localize({ es: 'Hola' }, 'en')).toBe('Hola')
  })

  it('RF-06 returns the text of the active language, and Spanish for blank English', () => {
    expect(localize({ es: 'Hola', en: 'Hello' }, 'en')).toBe('Hello')
    expect(localize({ es: 'Hola', en: 'Hello' }, 'es')).toBe('Hola')
    expect(localize({ es: 'Hola', en: '  ' }, 'en')).toBe('Hola')
    expect(localize(null, 'es')).toBe('')
  })
})
