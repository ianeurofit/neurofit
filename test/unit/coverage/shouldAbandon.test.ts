import { describe, expect, it } from 'vitest'
import { shouldAbandon } from '../../../shared/utils/coverage'

const now = new Date('2026-12-30T12:00:00Z')
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString()

describe('shouldAbandon', () => {
  it('T-HU018-04 after 30 days without activity, not before', () => {
    expect(shouldAbandon({ status: 'in_progress', last_activity_at: daysAgo(31) }, now)).toBe(true)
    expect(shouldAbandon({ status: 'in_progress', last_activity_at: daysAgo(29) }, now)).toBe(false)
  })

  it('T-HU018-04 only an assessment in progress', () => {
    expect(shouldAbandon({ status: 'completed', last_activity_at: daysAgo(90) }, now)).toBe(false)
  })
})
