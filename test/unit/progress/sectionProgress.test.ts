import { describe, expect, it } from 'vitest'
import { sectionProgress } from '../../../shared/utils/progress'
import { TEST_1_SECTIONS } from '../../../shared/utils/test1'

describe('sectionProgress', () => {
  it('T-HU011-01 section 3 of 13 is 23 %', () => {
    expect(sectionProgress([...TEST_1_SECTIONS], 3)).toEqual({ current: 3, total: 13, percent: 23 })
  })

  it('RF-01 the first and the last section, and a questionnaire without sections', () => {
    expect(sectionProgress([...TEST_1_SECTIONS], 1)).toEqual({ current: 1, total: 13, percent: 8 })
    expect(sectionProgress([...TEST_1_SECTIONS], 13)).toEqual({ current: 13, total: 13, percent: 100 })
    expect(sectionProgress([], 1)).toEqual({ current: 0, total: 0, percent: 0 })
    expect(sectionProgress(['A', 'B'], 9)).toEqual({ current: 2, total: 2, percent: 100 })
  })
})
