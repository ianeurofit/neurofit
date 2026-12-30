import { describe, expect, it } from 'vitest'
import { reconcileHidden } from '../../../shared/utils/conditions'
import type { Answer } from '../../../shared/types/assessment'
import { test1Questions } from '../../fixtures/test-1'

describe('reconcileHidden', () => {
  it('T-HU032-07 GEN_001 changes to no with GEN_002 answered: only GEN_002 becomes not applicable', () => {
    const answers: Answer[] = [
      { questionCode: 'GEN_001', value: 'no', state: 'answered' },
      { questionCode: 'GEN_002', value: ['madre'], state: 'answered' },
    ]
    expect(reconcileHidden(test1Questions, answers)).toEqual(['GEN_002'])
  })

  it('HU032 CA-03 answers already not applicable, and visible ones, are left alone', () => {
    const answers: Answer[] = [
      { questionCode: 'GEN_001', value: 'no', state: 'answered' },
      { questionCode: 'GEN_002', value: ['madre'], state: 'not_applicable' },
      { questionCode: 'GEN_003', value: null, state: 'declined' },
      { questionCode: 'MED_001', value: true, state: 'answered' },
      { questionCode: 'MED_002', value: 'Metformina', state: 'answered' },
    ]
    expect(reconcileHidden(test1Questions, answers)).toEqual(['GEN_003'])
  })
})
