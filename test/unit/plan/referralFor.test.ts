import { describe, expect, it } from 'vitest'
import { referralFor } from '../../../shared/utils/plan'

describe('referralFor', () => {
  it('T-HU023-04 follows the traffic light', () => {
    expect((['green', 'yellow', 'orange', 'red'] as const).map(referralFor)).toEqual(['none', 'follow_up', 'recommended', 'priority'])
  })
})
