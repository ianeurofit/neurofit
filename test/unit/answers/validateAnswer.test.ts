import { describe, expect, it } from 'vitest'
import { validateAnswer } from '../../../shared/utils/validateAnswer'
import type { AnswerQuestion } from '../../../shared/utils/validateAnswer'
import { test1Questions } from '../../fixtures/test-1'

const option = (value: string, isExclusive = false) => ({ value, label: { es: value }, score: null, isExclusive })
const q = (type: AnswerQuestion['type'], extra: Partial<AnswerQuestion> = {}): AnswerQuestion =>
  ({ type, config: {}, options: [], required: true, ...extra })

describe('validateAnswer', () => {
  it('T-HU013-01 numeric_scale 1–10: 0 and 11 are out of range, 1 and 10 are valid', () => {
    const scale = q('numeric_scale', { config: { min: 1, max: 10 } })

    expect(validateAnswer(scale, 0)).toEqual({ ok: false, code: 'out_of_range' })
    expect(validateAnswer(scale, 1)).toEqual({ ok: true, value: 1 })
    expect(validateAnswer(scale, 10)).toEqual({ ok: true, value: 10 })
    expect(validateAnswer(scale, 11)).toEqual({ ok: false, code: 'out_of_range' })
  })

  it('T-HU013-02 single_choice: a value that is not an option, and two values', () => {
    const single = q('single_choice', { options: [option('a'), option('b')] })

    expect(validateAnswer(single, 'zzz')).toEqual({ ok: false, code: 'unknown_option' })
    expect(validateAnswer(single, ['a', 'b'])).toEqual({ ok: false, code: 'wrong_type' })
    expect(validateAnswer(single, 'b')).toEqual({ ok: true, value: 'b' })
  })

  it('T-HU013-03 multiple_choice ["none", "hta"] with none exclusive is a conflict', () => {
    const multiple = q('multiple_choice', { options: [option('none', true), option('hta'), option('dm')] })

    expect(validateAnswer(multiple, ['none', 'hta'])).toEqual({ ok: false, code: 'exclusive_conflict' })
    expect(validateAnswer(multiple, ['hta', 'dm'])).toEqual({ ok: true, value: ['hta', 'dm'] })
    expect(validateAnswer(multiple, ['none'])).toEqual({ ok: true, value: ['none'] })
  })

  it('T-HU013-03 the exclusive values may also come from config (HIS_001 of the Test 1)', () => {
    const his001 = test1Questions.find(question => question.code === 'HIS_001')!
    const question = q('multiple_choice', { options: his001.options, config: his001.config })

    expect(validateAnswer(question, ['ninguna', his001.options[0]!.value])).toEqual({ ok: false, code: 'exclusive_conflict' })
  })

  it('T-HU013-05 open_text: trims, rejects 1001 characters and an empty required answer', () => {
    const open = q('open_text', { config: { maxLength: 1000 } })

    expect(validateAnswer(open, '  hola  ')).toEqual({ ok: true, value: 'hola' })
    expect(validateAnswer(open, 'x'.repeat(1001))).toEqual({ ok: false, code: 'too_long' })
    expect(validateAnswer(open, '')).toEqual({ ok: false, code: 'required' })
    expect(validateAnswer(open, '   ')).toEqual({ ok: false, code: 'required' })
  })

  it('RF-02 multiple_choice: unknown options, repeated values, a non-list and an empty list', () => {
    const multiple = q('multiple_choice', { options: [option('hta'), option('dm')] })

    expect(validateAnswer(multiple, ['hta', 'xx'])).toEqual({ ok: false, code: 'unknown_option' })
    expect(validateAnswer(multiple, ['hta', 'hta'])).toEqual({ ok: true, value: ['hta'] })
    expect(validateAnswer(multiple, 'hta')).toEqual({ ok: false, code: 'wrong_type' })
    expect(validateAnswer(multiple, [])).toEqual({ ok: false, code: 'required' })
  })

  it('RF-01 numbers: wrong types, decimals in an integer scale, agreement 1–5 and free numbers', () => {
    expect(validateAnswer(q('numeric_free', { config: { min: 0, max: 120 } }), '7')).toEqual({ ok: false, code: 'wrong_type' })
    expect(validateAnswer(q('numeric_free', { config: { min: 0, max: 120 } }), Number.NaN)).toEqual({ ok: false, code: 'wrong_type' })
    expect(validateAnswer(q('numeric_free', { config: { min: 0, max: 120 } }), 72.5)).toEqual({ ok: true, value: 72.5 })
    expect(validateAnswer(q('numeric_free', { config: { min: 0 } }), -1)).toEqual({ ok: false, code: 'out_of_range' })
    expect(validateAnswer(q('numeric_free'), 99999)).toEqual({ ok: true, value: 99999 })
    expect(validateAnswer(q('numeric_scale', { config: { min: 1, max: 10 } }), 5.5)).toEqual({ ok: false, code: 'wrong_type' })
    expect(validateAnswer(q('agreement'), 6)).toEqual({ ok: false, code: 'out_of_range' })
    expect(validateAnswer(q('agreement'), 5)).toEqual({ ok: true, value: 5 })
  })

  it('RF-02 true_false takes a boolean', () => {
    expect(validateAnswer(q('true_false'), true)).toEqual({ ok: true, value: true })
    expect(validateAnswer(q('true_false'), 'true')).toEqual({ ok: false, code: 'wrong_type' })
  })

  it('RF-03 an optional question may stay empty', () => {
    expect(validateAnswer(q('open_text', { required: false }), '  ')).toEqual({ ok: true, value: null })
    expect(validateAnswer(q('numeric_free', { required: false }), null)).toEqual({ ok: true, value: null })
    expect(validateAnswer(q('numeric_free'), undefined)).toEqual({ ok: false, code: 'required' })
  })
})
