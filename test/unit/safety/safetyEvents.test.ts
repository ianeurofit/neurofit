import { describe, expect, it, vi } from 'vitest'
import { reviewSafetyEvent } from '../../../server/utils/safetyEvents'

const ID = 'c0000000-0000-0000-0000-000000001906'

describe('review of a safety alert', () => {
  it('marks it with who reviewed it and when', async () => {
    const markReviewed = vi.fn(async () => true)

    await expect(reviewSafetyEvent({ markReviewed }, ID, { reviewed: true }, 'evaluator-1')).resolves.toEqual({ reviewed: true })
    expect(markReviewed).toHaveBeenCalledWith(ID, 'evaluator-1', expect.any(String))
  })

  it('asks for an explicit review and does not invent one', async () => {
    const markReviewed = vi.fn(async () => true)

    for (const body of [null, {}, { reviewed: 'yes' }, { reviewed: false }]) {
      await expect(reviewSafetyEvent({ markReviewed }, ID, body, 'evaluator-1')).rejects.toMatchObject({ statusCode: 422 })
    }
    expect(markReviewed).not.toHaveBeenCalled()
  })

  it('answers 404 when the alert is not of their patients', async () => {
    await expect(reviewSafetyEvent({ markReviewed: async () => false }, ID, { reviewed: true }, 'e')).rejects.toMatchObject({ statusCode: 404 })
  })
})
