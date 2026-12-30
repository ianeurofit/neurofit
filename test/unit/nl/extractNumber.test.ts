import { describe, expect, it } from 'vitest'
import { extractNumber } from '../../../shared/utils/nlMapping'

describe('extractNumber', () => {
  it('T-HU017-02 gives nothing without a number, so the anchor is offered', () => {
    expect(extractNumber('bastante', 'es')).toBeNull()
    expect(extractNumber('un poco', 'es')).toBeNull()
  })

  it('T-HU017-05 understands halves, words and ranges', () => {
    expect(extractNumber('unas 5 horas y media', 'es')).toEqual({ value: 5.5, confidence: 1 })
    expect(extractNumber('entre 5 y 6', 'es')).toEqual({ value: 5.5, confidence: 0.8 })
  })

  it.each([
    ['cinco y media', 5.5], ['7', 7], ['6,5 horas', 6.5], ['unas ocho horas', 8], ['media hora', 0.5], ['una hora', 1], ['treinta y dos', 32],
    ['five and a half', 5.5], ['about seven hours', 7], ['5 o 6', 5.5], ['between 5 and 6', 5.5], ['de 5 a 6 horas', 5.5],
  ])('T-HU017-05 %s', (text, expected) => {
    expect(extractNumber(text as string, 'es')?.value).toBe(expected)
  })

  it('T-HU017-05 does not pick between unrelated numbers', () => {
    expect(extractNumber('tengo 3 hijos y duermo 5 horas', 'es')).toBeNull()
  })
})
