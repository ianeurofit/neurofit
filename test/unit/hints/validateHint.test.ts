import { describe, expect, it } from 'vitest'
import { validateHint } from '../../../shared/utils/hints'
import type { HintQuestion } from '../../../shared/utils/hints'

const option = (value: string) => ({ value, label: { es: value }, score: null, isExclusive: false })
const F5 = ['never', 'rarely', 'sometimes', 'often', 'always'].map(option)

const f5 = (hint: HintQuestion['conversational_hint'], code = 'MEM_001'): HintQuestion =>
  ({ code, type: 'single_choice', options: F5, conversational_hint: hint })

const examples = (locale: 'es' | 'en', values: string[]) => values.map(value => ({ text: `frase ${value}`, locale, value }))

describe('validateHint', () => {
  it('T-HU033-01 a hint without en is missing_locale', () => {
    expect(validateHint({ code: 'DAT_001', type: 'numeric_free', options: [], conversational_hint: { es: 'Averigua la edad.' } }))
      .toEqual([{ field: 'conversationalHint.en', code: 'missing_locale' }])
  })

  it('T-HU033-02 an F5 question with 1 example in es is examples_count', () => {
    const hint = { es: 'Averigua…', en: 'Find out…', examples: [...examples('es', ['never']), ...examples('en', ['never', 'always'])] }
    expect(validateHint(f5(hint))).toEqual([{ field: 'conversationalHint.examples.es', code: 'examples_count' }])
  })

  it('HU033 RF-02 2–3 examples per language on F5, FC and CMP5; none needed elsewhere', () => {
    const complete = { es: 'Averigua…', en: 'Find out…', examples: [...examples('es', ['never', 'often']), ...examples('en', ['rarely', 'always', 'sometimes'])] }
    expect(validateHint(f5(complete))).toEqual([])

    const four = { ...complete, examples: [...complete.examples, ...examples('es', ['always', 'rarely'])] }
    expect(validateHint(f5(four))).toEqual([{ field: 'conversationalHint.examples.es', code: 'examples_count' }])

    const fc = ['never', 'days_1_2', 'days_3_5', 'daily'].map(option)
    expect(validateHint({ code: 'NUT_001', type: 'single_choice', options: fc, conversational_hint: { es: 'a', en: 'b' } }))
      .toEqual([
        { field: 'conversationalHint.examples.es', code: 'examples_count' },
        { field: 'conversationalHint.examples.en', code: 'examples_count' },
      ])

    const other = [option('familia'), option('pareja')]
    expect(validateHint({ code: 'DAT_010', type: 'single_choice', options: other, conversational_hint: { es: 'a', en: 'b' } })).toEqual([])
  })

  it('HU033 an example must be an option of the question', () => {
    const hint = { es: 'a', en: 'b', examples: [...examples('es', ['never', 'maybe']), ...examples('en', ['never', 'always'])] }
    expect(validateHint(f5(hint))).toEqual([{ field: 'conversationalHint.examples', code: 'invalid_example' }])
  })

  it('HU033 CA-01 a question without hint is missing_hint; both languages missing are reported once each', () => {
    expect(validateHint({ code: 'DAT_001', type: 'numeric_free', options: [], conversational_hint: null }))
      .toEqual([{ field: 'conversationalHint', code: 'missing_hint' }])
    expect(validateHint({ code: 'DAT_001', type: 'numeric_free', options: [], conversational_hint: { es: ' ', en: '' } }))
      .toEqual([{ field: 'conversationalHint.es', code: 'missing_locale' }, { field: 'conversationalHint.en', code: 'missing_locale' }])
  })

  it('HU033 RF-03 SUB, EMO and DAT_011 need sensitive: true', () => {
    const plain = { code: 'SUB_003', type: 'true_false' as const, options: [], conversational_hint: { es: 'a', en: 'b' } }
    expect(validateHint(plain)).toEqual([{ field: 'conversationalHint.sensitive', code: 'sensitive_required' }])
    expect(validateHint({ ...plain, conversational_hint: { es: 'a', en: 'b', sensitive: true } })).toEqual([])
  })
})
