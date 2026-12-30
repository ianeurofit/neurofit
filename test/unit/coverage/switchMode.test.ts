import { describe, expect, it, vi } from 'vitest'
import { switchMode } from '../../../server/utils/assessmentMode'
import type { AssessmentStatus } from '../../../shared/types/assessment'

const deps = (status: AssessmentStatus | null) => ({ load: async () => (status ? { status } : null), update: vi.fn(async () => {}) })

describe('switchMode', () => {
  it('T-HU018-05 changes an open assessment to mixed', async () => {
    const d = deps('in_progress')

    expect(await switchMode(d, 'a1', { mode: 'mixed' })).toEqual({ id: 'a1', mode: 'mixed' })
    expect(d.update).toHaveBeenCalledWith('a1', 'mixed')
  })

  it.each([
    ['in_progress', { mode: 'form' }, 422],
    [null, { mode: 'mixed' }, 404],
    ['completed', { mode: 'mixed' }, 409],
    ['abandoned', { mode: 'mixed' }, 409],
  ] as const)('T-HU018-05 %s %o answers %i', async (status, body, statusCode) => {
    await expect(switchMode(deps(status), 'a1', body)).rejects.toMatchObject({ statusCode })
  })
})
