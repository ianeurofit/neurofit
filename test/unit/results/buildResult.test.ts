import { describe, expect, it } from 'vitest'
import { computeBrainIndex } from '../../../shared/utils/brainIndex'
import { buildRiskFactors } from '../../../shared/utils/factors'
import { profileQuestions, profiles, scoringModel } from '../../fixtures/profiles'

describe('buildRiskFactors', () => {
  it('T-HU021-03 keeps the current cognitive signals apart from the future risk', () => {
    const { answers } = profiles.find(profile => profile.id === 'perfil_03')!
    const index = computeBrainIndex(profileQuestions, answers, scoringModel)
    const result = buildRiskFactors(answers, profileQuestions, scoringModel, index)

    expect(Object.keys(result).sort()).toEqual(['cognitive_signals', 'future_risk'])
    expect(result.cognitive_signals.map(signal => signal.area)).toEqual(['MEM', 'ATT', 'EXEC', 'LANG', 'ORI', 'FUNC'])
    expect(result.future_risk.modifiable.length).toBeGreaterThan(0)
  })
})
