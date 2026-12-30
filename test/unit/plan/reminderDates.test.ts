import { describe, expect, it } from 'vitest'
import { reminderDates } from '../../../shared/utils/plan'

describe('reminderDates', () => {
  it('T-HU023-05 schedules +30, +60, +90 and +180 days', () => {
    expect(reminderDates(new Date('2026-01-01T00:00:00Z')).map(date => date.toISOString().slice(0, 10)))
      .toEqual(['2026-01-31', '2026-03-02', '2026-04-01', '2026-06-30'])
  })
})
