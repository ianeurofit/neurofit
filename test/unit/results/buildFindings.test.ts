import { describe, expect, it } from 'vitest'
import { buildFindings, domainScores } from '../../../shared/utils/findings'
import type { Answer } from '../../../shared/types/assessment'
import { profileQuestions, profiles, scoringModel } from '../../fixtures/profiles'

const LEVELS = { Verde: 'green', Amarillo: 'yellow', Naranja: 'orange', Rojo: 'red' } as const
const findings = (answers: Answer[]) => buildFindings(domainScores(profileQuestions, answers, scoringModel), scoringModel)

describe('buildFindings', () => {
  it.each(['Sin señales', 'Valoración prioritaria'])('T-HU020-01 gives the expected level per domain of "%s"', (name) => {
    const profile = profiles.find(item => item.name === name)!
    const byDomain = new Map(findings(profile.answers).map(finding => [finding.domain, finding.level]))

    for (const area of scoringModel.areas) {
      expect(byDomain.get(area.code), area.name).toBe(LEVELS[profile.expected.areas![area.name]!.level as keyof typeof LEVELS])
    }
  })

  it('T-HU020-03 keeps the answers behind each finding', () => {
    const memory = findings([
      { questionCode: 'MEM_001', value: 'always', state: 'answered' },
      { questionCode: 'MEM_004', value: 'often', state: 'answered' },
      { questionCode: 'MEM_005', value: 'never', state: 'answered' },
    ]).find(finding => finding.domain === 'MEM')!

    expect(memory.evidence).toEqual(['MEM_001', 'MEM_004'])
  })
})
