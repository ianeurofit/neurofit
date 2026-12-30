import { describe, expect, it } from 'vitest'
import { firstPending } from '../../../shared/utils/progress'
import type { Answer } from '../../../shared/types/assessment'

const q = (code: string, extra: Record<string, unknown> = {}) => ({ code, required: true, dependsOn: null, ...extra })
const answered = (questionCode: string, value: Answer['value'] = 'x'): Answer => ({ questionCode, value, state: 'answered' })

describe('firstPending', () => {
  it('T-HU011-04 required 1 and 3 answered, 2 pending → the code of 2', () => {
    const questions = [q('Q1'), q('Q2'), q('Q3')]

    expect(firstPending(questions, [answered('Q1'), answered('Q3')])).toBe('Q2')
  })

  it('RF-04 skips optional, hidden and declined questions; null when nothing is pending', () => {
    const questions = [
      q('Q1', { required: false }),
      q('Q2', { dependsOn: { questionCode: 'Q4', op: 'eq', value: true } }),
      q('Q3'),
      q('Q4'),
    ]

    expect(firstPending(questions, [])).toBe('Q3')
    expect(firstPending(questions, [{ questionCode: 'Q3', value: null, state: 'declined' }])).toBe('Q4')
    expect(firstPending(questions, [{ questionCode: 'Q3', value: null, state: 'declined' }, answered('Q4', false)])).toBeNull()
  })

  it('T-HU012-07 resuming with answers of the patient and of the evaluator → the first one still pending', () => {
    const questions = [q('DAT_001'), q('DAT_002'), q('MEM_001'), q('MEM_002')]
    const answers: Answer[] = [
      { questionCode: 'DAT_001', value: 70, state: 'answered', source: 'form' },
      { questionCode: 'DAT_002', value: 'f', state: 'answered', source: 'evaluator' },
      { questionCode: 'MEM_002', value: null, state: 'declined', source: 'evaluator' },
    ]

    expect(firstPending(questions, answers)).toBe('MEM_001')
    expect(firstPending(questions, [...answers, { questionCode: 'MEM_001', value: true, state: 'answered', source: 'evaluator' }])).toBeNull()
  })
})
