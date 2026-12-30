import { describe, expect, it } from 'vitest'
import { mapAgreement, mapFrequency } from '../../../shared/utils/nlMapping'

const value = (text: string, locale: 'es' | 'en' = 'es') => mapFrequency(text, locale)?.value ?? null

describe('mapFrequency', () => {
  it('T-HU017-01 maps everyday expressions to their option', () => {
    expect(value('casi siempre')).toBe('often')
    expect(value('a veces me pasa')).toBe('sometimes')
    expect(value('never', 'en')).toBe('never')
  })

  it('T-HU017-01 the longest expression wins', () => {
    expect(value('casi nunca')).toBe('rarely')
    expect(value('Siempre')).toBe('always')
    expect(value('muy pocas veces')).toBe('rarely')
  })

  it('T-HU017-01 takes the examples of the question first', () => {
    const examples = [{ text: 'me levanto a cada rato', value: 'often', locale: 'es' as const }]

    expect(mapFrequency('uy, me levanto a cada rato', 'es', examples)).toEqual({ value: 'often', confidence: 0.95 })
  })

  it('T-HU017-01 does not guess when two answers fit or none does', () => {
    expect(value('a veces sí y a veces casi nunca')).toBeNull()
    expect(value('no siempre')).toBeNull()
    expect(value('duermo en la sala')).toBeNull()
  })

  it('T-HU017-01 knows the scale of days and the one of agreement', () => {
    const days = ['never', 'days_1_2', 'days_3_5', 'daily']

    expect(mapFrequency('todos los días', 'es', [], days)?.value).toBe('daily')
    expect(mapFrequency('uno o dos días por semana', 'es', [], days)?.value).toBe('days_1_2')
    expect(mapAgreement('totalmente de acuerdo', 'es')?.value).toBe(5)
    expect(mapAgreement('en desacuerdo', 'es')?.value).toBe(2)
  })
})
