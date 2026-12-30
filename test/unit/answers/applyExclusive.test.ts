import { describe, expect, it } from 'vitest'
import { applyExclusive } from '../../../shared/utils/validateAnswer'
import { test1Questions } from '../../fixtures/test-1'

const exclusiveOf = (code: string) => test1Questions.find(item => item.code === code)!.config.exclusiveValues as string[]

describe('applyExclusive', () => {
  it('T-HU032-08 HIS_001: marking none with two conditions leaves only none', () => {
    const exclusive = exclusiveOf('HIS_001')
    expect(exclusive).toEqual(['ninguna'])
    expect(applyExclusive(['hipertension', 'diabetes'], 'ninguna', exclusive)).toEqual(['ninguna'])
  })

  it('HU032 CA-04 PHY_003: an option after none replaces it, and clicking a marked option unmarks it', () => {
    const exclusive = exclusiveOf('PHY_003')
    expect(exclusive).toEqual(['ninguna'])
    expect(applyExclusive(['ninguna'], 'caminar', exclusive)).toEqual(['caminar'])
    expect(applyExclusive(['caminar'], 'nadar', exclusive)).toEqual(['caminar', 'nadar'])
    expect(applyExclusive(['caminar', 'nadar'], 'caminar', exclusive)).toEqual(['nadar'])
    expect(applyExclusive(['ninguna'], 'ninguna', exclusive)).toEqual([])
  })

  it('T-HU013-04 selecting none with hta and dm marked leaves only none', () => {
    expect(applyExclusive(['hta', 'dm'], 'none', ['none'])).toEqual(['none'])
  })
})
