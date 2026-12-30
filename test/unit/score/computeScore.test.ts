import { describe, expect, it } from 'vitest'
import { computeScore } from '../../../shared/utils/score'
import type { QuestionOption, QuestionType } from '../../../shared/types/assessment'
import { scaleCatalogue } from '../../fixtures/scales'

const f5 = scaleCatalogue.find(scale => scale.code === 'F5')!.options.map(option => ({ ...option, isExclusive: false }))
const options = (scores: Array<[string, number | null]>): QuestionOption[] =>
  scores.map(([value, score]) => ({ value, label: { es: value }, score, isExclusive: false }))
const question = (type: QuestionType, list: QuestionOption[] = []) => ({ type, options: list })

describe('computeScore', () => {
  it('T-HU014-02 single F5 "A menudo" → 3, multiple with 2 options → their sum, numeric 7 → 7, open_text → null', () => {
    expect(computeScore(question('single_choice', f5), 'often')).toBe(3)
    expect(computeScore(question('multiple_choice', options([['a', 1], ['b', 2], ['c', 5]])), ['a', 'c'])).toBe(6)
    expect(computeScore(question('numeric_free'), 7)).toBe(7)
    expect(computeScore(question('numeric_scale'), 7)).toBe(7)
    expect(computeScore(question('agreement'), 4)).toBe(4)
    expect(computeScore(question('open_text'), 'Me cuesta recordar nombres')).toBeNull()
  })

  it('T-HU014-03 a declined answer (no value) has no score', () => {
    expect(computeScore(question('single_choice', f5), null)).toBeNull()
    expect(computeScore(question('numeric_free'), null)).toBeNull()
  })

  it('RF-02 options without a score, unknown values and yes/no give null', () => {
    expect(computeScore(question('single_choice', options([['yes', null], ['no', null]])), 'yes')).toBeNull()
    expect(computeScore(question('single_choice', f5), 'whenever')).toBeNull()
    expect(computeScore(question('multiple_choice', options([['a', null], ['b', null]])), ['a', 'b'])).toBeNull()
    expect(computeScore(question('multiple_choice', options([['a', 2], ['b', null]])), ['a', 'b'])).toBe(2)
    expect(computeScore(question('multiple_choice', options([['a', 2]])), [])).toBeNull()
    expect(computeScore(question('true_false'), true)).toBeNull()
    expect(computeScore(question('numeric_free'), '7')).toBeNull()
  })
})
