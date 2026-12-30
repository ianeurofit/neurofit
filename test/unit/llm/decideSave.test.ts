import { describe, expect, it } from 'vitest'
import { decideSave } from '../../../server/utils/llm/tools/saveAnswer'
import { question } from '../../fixtures/toolContext'

const args = (value: unknown, confidence: number) => ({ question_code: 'SLP_001', value, confidence, evidence: 'x' })

describe('decideSave', () => {
  it('T-HU016-02 saves a valid value with enough confidence, 0.75 included', () => {
    expect(decideSave(args('5', 0.9), question('SLP_001'))).toBe('save')
    expect(decideSave(args('5', 0.75), question('SLP_001'))).toBe('save')
  })

  it('T-HU016-03 asks to confirm below the threshold', () => {
    expect(decideSave(args('5', 0.6), question('SLP_001'))).toBe('confirm')
    expect(decideSave(args('5', 0.9), question('SLP_001'), 0.95)).toBe('confirm')
  })

  it('T-HU016-04 rejects a value that is not an option', () => {
    expect(decideSave(args('7', 0.9), question('SLP_001'))).toEqual({ reject: 'unknown_option' })
  })

  it('T-HU016-04 rejects an empty value, even in an optional question', () => {
    expect(decideSave(args('', 0.9), question('SLP_001', { required: false }))).toEqual({ reject: 'required' })
  })
})
