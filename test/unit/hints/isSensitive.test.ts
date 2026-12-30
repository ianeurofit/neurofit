import { describe, expect, it } from 'vitest'
import { isSensitive } from '../../../shared/utils/hints'

describe('isSensitive', () => {
  it('T-HU033-03 SUB_003, EMO_001 and DAT_011 are sensitive; MEM_001 is not', () => {
    expect(['SUB_003', 'EMO_001', 'DAT_011', 'MEM_001'].map(isSensitive)).toEqual([true, true, true, false])
  })

  it('HU033 only those prefixes and DAT_011', () => {
    expect(['SUB_001', 'EMO_009', 'DAT_010', 'SUBX_001', 'MEM_SUB'].map(isSensitive)).toEqual([true, true, false, false, false])
  })
})
