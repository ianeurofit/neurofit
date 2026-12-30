import { describe, expect, it } from 'vitest'
import { coverage, isComplete, isConfirmation } from '../../../shared/utils/coverage'
import type { Answer } from '../../../shared/types/assessment'

const q = (code: string, sectionId: string, extra = {}) => ({ code, sectionId, required: true, dependsOn: null, ...extra })
const questions = [
  q('A', 's1'),
  q('B', 's1'),
  q('C', 's1', { dependsOn: { q: 'A', op: 'eq' as const, v: 'no' } }),
  q('D', 's2'),
  q('E', 's2', { required: false }),
]
const answers: Answer[] = [{ questionCode: 'A', value: 'yes', state: 'answered' }, { questionCode: 'B', value: null, state: 'declined' }]

describe('coverage', () => {
  it('T-HU018-01 counts answered, declined and hidden by condition as resolved', () => {
    expect(coverage(questions, answers)).toEqual([{ sectionId: 's1', resolved: 3, total: 3 }, { sectionId: 's2', resolved: 0, total: 1 }])
  })

  it('T-HU018-01 is complete when every required question is resolved', () => {
    expect(isComplete(coverage(questions, answers))).toBe(false)
    expect(isComplete(coverage(questions, [...answers, { questionCode: 'D', value: 1, state: 'answered' }]))).toBe(true)
  })

  it.each(['sí', 'Sí, está todo bien', 'si, confirmo', 'correcto', 'de acuerdo', 'yes', 'that is right'])('T-HU018-03 a confirmation: %s', (text) => {
    expect(isConfirmation(text)).toBe(true)
  })

  it.each(['no', 'sí, pero cambia una cosa', 'si quieres después', 'espera', 'duermo cinco horas', 'yes but wait'])('T-HU018-03 not a confirmation: %s', (text) => {
    expect(isConfirmation(text)).toBe(false)
  })
})
