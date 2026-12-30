import { describe, expect, it } from 'vitest'
import { answerSourceFor } from '../../../shared/utils/access'

describe('answerSourceFor', () => {
  it('T-HU012-04 answerSourceFor("evaluator", "form") → "evaluator"', () => {
    expect(answerSourceFor('evaluator', 'form')).toBe('evaluator')
  })

  it('RF-03 an evaluator is always the source, whatever the mode; the patient follows the mode', () => {
    expect(answerSourceFor('evaluator', 'conversation')).toBe('evaluator')
    expect(answerSourceFor('user', 'form')).toBe('form')
    expect(answerSourceFor('user', 'mixed')).toBe('form')
    expect(answerSourceFor('user', 'conversation')).toBe('conversation')
  })
})
