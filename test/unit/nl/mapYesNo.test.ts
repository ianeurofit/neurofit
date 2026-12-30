import { describe, expect, it } from 'vitest'
import { mapYesNo } from '../../../shared/utils/nlMapping'

describe('mapYesNo', () => {
  it('T-HU017-03 only takes a clear yes or no', () => {
    expect(mapYesNo('sí, claro', 'es')).toBe(true)
    expect(mapYesNo('no', 'es')).toBe(false)
    expect(mapYesNo('depende', 'es')).toBeNull()
  })

  it.each([['Sí, me lo dijeron', true], ['no, para nada', false], ['yes, of course', true], ['not at all', false]])('T-HU017-03 %s', (text, expected) => {
    expect(mapYesNo(text as string, 'es')).toBe(expected)
  })

  it.each(['no sé', 'tal vez', 'si duermo mal me pasa', 'no mucho', 'a veces', 'maybe', 'sí y no'])('T-HU017-03 unclear: %s', (text) => {
    expect(mapYesNo(text, 'es')).toBeNull()
  })

  // Telling that it happened is another way of saying yes.
  it.each([
    'me lo diagnosticaron el año pasado', 'me lo diagnosticaron hace 10 años', 'hace diez años me lo diagnosticaron', 'Me la detectaron hace dos años', 'sí, me diagnosticaron en 2024', 'el año pasado me lo diagnosticaron',
    'ya me lo han dicho', 'lo tengo desde niño', 'la padezco hace tiempo', 'i was diagnosed last year', 'i have had it for years',
  ])('T-HU017-03 a statement is a yes: %s', (text) => {
    expect(mapYesNo(text, 'es')).toBe(true)
  })

  it.each(['nunca me lo han diagnosticado', 'no me la detectaron', 'no lo tengo', 'i was never diagnosed'])('T-HU017-03 a denied statement is a no: %s', (text) => {
    expect(mapYesNo(text, 'es')).toBe(false)
  })

  it.each([
    'a mi mamá se lo diagnosticaron', 'creo que me lo diagnosticaron', 'me lo dijeron pero no era', 'me diagnosticaron ansiedad', 'me dijeron que no lo tengo', 'todavía no sé si lo tengo',
  ])('T-HU017-03 still unclear: %s', (text) => {
    expect(mapYesNo(text, 'es')).toBeNull()
  })

  const own = [
    { text: 'me operaron', value: 'yes', locale: 'es' as const },
    { text: 'no me operaron', value: 'no', locale: 'es' as const },
    { text: 'lo tengo', value: 'unclear', locale: 'es' as const },
  ]

  it('T-HU017-07 the phrases of the question come before the general list', () => {
    expect(mapYesNo('pues me operaron en mayo', 'es', own)).toBe(true)
    expect(mapYesNo('no me operaron', 'es', own)).toBe(false)
    expect(mapYesNo('lo tengo', 'es', own)).toBeNull()

    // Other questions keep the general list.
    expect(mapYesNo('lo tengo', 'es')).toBe(true)
    expect(mapYesNo('me operaron', 'es')).toBeNull()
  })

  it('T-HU017-07 two phrases that disagree ask again', () => {
    expect(mapYesNo('me operaron, pero lo tengo', 'es', own)).toBeNull()
  })
})
