import { describe, expect, it } from 'vitest'
import { anonymizeAnswers } from '../../../shared/utils/privacy'

const row = (type: string, value: unknown, extra: Record<string, unknown> = {}) => ({
  id: `r-${type}`, question_type: type, value: value === null ? null : { v: value }, state: 'answered', score: 2,
  source: 'conversation', confidence: 0.9, evidence: 'Mi esposa me lo dice a menudo', answered_by: 'p1', ...extra,
})

describe('anonymizeAnswers', () => {
  it('T-HU014-08 removes the evidence and the free text', () => {
    const rows = anonymizeAnswers([row('open_text', 'Trabajé en Medellín hasta 2019'), row('single_choice', 'often')])

    expect(rows.map(item => item.evidence)).toEqual([null, null])
    expect(rows[0]!.value).toBeNull()
  })

  it('RF-07 keeps what the statistics need and unlinks the person who answered', () => {
    const [choice] = anonymizeAnswers([row('single_choice', 'often')])

    expect(choice).toMatchObject({ id: 'r-single_choice', value: { v: 'often' }, state: 'answered', score: 2, answered_by: null })
  })

  it('RF-07 does not change the rows it receives', () => {
    const original = row('open_text', 'texto')
    anonymizeAnswers([original])

    expect(original.evidence).toBe('Mi esposa me lo dice a menudo')
  })
})
