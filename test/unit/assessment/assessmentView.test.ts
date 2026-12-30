import { describe, expect, it } from 'vitest'
import { toFormAnswer, toFormQuestion } from '../../../shared/utils/assessment'

describe('assessment view (GET /api/assessments/:id)', () => {
  it('HU011 a question for the form carries no score, weight nor clinical note', () => {
    const question = toFormQuestion({
      id: 'q1', section_id: 's1', code: 'MEM_001', prompt: { es: '¿Olvidas?' }, type: 'single_choice', config: { scaleCode: 'F5' },
      required: true, allows_decline: false, position: 1, depends_on: null, weight: 2, clinical_note: 'nota', conversational_hint: { es: 'x' },
      options: [{ value: 'often', label: { es: 'A menudo' }, score: 3, position: 2, is_exclusive: false }, { value: 'never', label: { es: 'Nunca' }, score: 0, position: 1, is_exclusive: false }],
    })

    expect(question).toEqual({
      id: 'q1', sectionId: 's1', code: 'MEM_001', prompt: { es: '¿Olvidas?' }, type: 'single_choice', config: { scaleCode: 'F5' },
      required: true, allowsDecline: false, position: 1, dependsOn: null,
      options: [{ value: 'never', label: { es: 'Nunca' }, isExclusive: false }, { value: 'often', label: { es: 'A menudo' }, isExclusive: false }],
    })
    expect(JSON.stringify(question)).not.toMatch(/score|weight|clinical|hint/)
  })

  it('HU011 CA-04 a stored answer comes back by code, unwrapped from { v }', () => {
    const codes = new Map([['q1', 'MEM_001'], ['q2', 'SUB_003']])

    expect(toFormAnswer({ question_id: 'q1', value: { v: 'often' }, state: 'answered' }, codes)).toEqual({ questionCode: 'MEM_001', value: 'often', state: 'answered' })
    expect(toFormAnswer({ question_id: 'q2', value: null, state: 'declined' }, codes)).toEqual({ questionCode: 'SUB_003', value: null, state: 'declined' })
    expect(toFormAnswer({ question_id: 'zz', value: null, state: 'declined' }, codes)).toBeNull()
  })

  it('HU012 CA-04 a stored answer keeps its source, so the evaluator tells who answered', () => {
    const codes = new Map([['q1', 'MEM_001']])

    expect(toFormAnswer({ question_id: 'q1', value: { v: true }, state: 'answered', source: 'evaluator' }, codes))
      .toEqual({ questionCode: 'MEM_001', value: true, state: 'answered', source: 'evaluator' })
  })
})
