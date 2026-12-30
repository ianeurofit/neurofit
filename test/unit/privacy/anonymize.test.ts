import { describe, expect, it, vi } from 'vitest'
import { processDeletion } from '../../../server/utils/privacy'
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

describe('deletion request', () => {
  const deps = () => ({
    createRequest: vi.fn(async () => 'r1'),
    anonymize: vi.fn(async () => {}),
    deleteAccount: vi.fn(async () => {}),
    completeRequest: vi.fn(async () => {}),
  })

  it('T-HU025-02 anonymises and then deletes the account', async () => {
    const steps = deps()

    await processDeletion(steps, 'p1', { confirm: true })

    expect(steps.anonymize).toHaveBeenCalledWith('p1')
    expect(steps.deleteAccount).toHaveBeenCalledWith('p1')
    expect(steps.anonymize.mock.invocationCallOrder[0]!).toBeLessThan(steps.deleteAccount.mock.invocationCallOrder[0]!)
    expect(steps.completeRequest).toHaveBeenCalledWith('r1')
  })

  it('does nothing without the confirmation', async () => {
    const steps = deps()

    await expect(processDeletion(steps, 'p1', {})).rejects.toMatchObject({ statusCode: 422 })
    expect(steps.createRequest).not.toHaveBeenCalled()
    expect(steps.anonymize).not.toHaveBeenCalled()
  })

  it('keeps the account and the request pending when anonymising fails', async () => {
    const steps = { ...deps(), anonymize: vi.fn(async () => {
      throw new Error('boom')
    }) }

    await expect(processDeletion(steps, 'p1', { confirm: true })).rejects.toThrow('boom')
    expect(steps.deleteAccount).not.toHaveBeenCalled()
    expect(steps.completeRequest).not.toHaveBeenCalled()
  })
})
