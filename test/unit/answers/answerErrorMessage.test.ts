import { describe, expect, it } from 'vitest'
import { answerErrorMessage } from '../../../shared/utils/validateAnswer'

const q = (type: 'numeric_scale' | 'numeric_free' | 'open_text' | 'multiple_choice', config: Record<string, unknown> = {}, options: Array<{ value: string, isExclusive: boolean, label?: { es: string, en?: string } }> = []) =>
  ({ type, config, options, required: true })

describe('answerErrorMessage', () => {
  it('HU013 RF-01 an out of range number names the range it accepts', () => {
    expect(answerErrorMessage('out_of_range', q('numeric_scale', { min: 1, max: 10 }), 'es'))
      .toEqual({ key: 'errors.answer.out_of_range', params: { min: 1, max: 10 } })
    expect(answerErrorMessage('out_of_range', q('numeric_free', { min: 0 }), 'es'))
      .toEqual({ key: 'errors.answer.out_of_range_min', params: { min: 0 } })
    expect(answerErrorMessage('out_of_range', q('numeric_free', { max: 120 }), 'es'))
      .toEqual({ key: 'errors.answer.out_of_range_max', params: { max: 120 } })
  })

  it('HU013 RF-02 RF-03 a long text names its limit; a conflict names the exclusive option', () => {
    expect(answerErrorMessage('too_long', q('open_text', { maxLength: 500 }), 'es')).toEqual({ key: 'errors.answer.too_long', params: { max: 500 } })
    expect(answerErrorMessage('exclusive_conflict', q('multiple_choice', {}, [{ value: 'none', isExclusive: true, label: { es: 'Ninguna', en: 'None' } }]), 'en'))
      .toEqual({ key: 'errors.answer.exclusive_conflict', params: { option: 'None' } })
  })

  it('HU013 the other codes need no parameters', () => {
    expect(answerErrorMessage('required', q('open_text'), 'es')).toEqual({ key: 'errors.answer.required', params: {} })
    expect(answerErrorMessage('assessment_closed', q('open_text'), 'es')).toEqual({ key: 'errors.answer.assessment_closed', params: {} })
  })
})
