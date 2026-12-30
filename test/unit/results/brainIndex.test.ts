import { describe, expect, it } from 'vitest'
import { computeBrainIndex, raisedAlerts } from '../../../shared/utils/brainIndex'
import type { Answer } from '../../../shared/types/assessment'
import { profileQuestions, profiles, scoringModel } from '../../fixtures/profiles'

const LEVELS = { Verde: 'green', Amarillo: 'yellow', Naranja: 'orange', Rojo: 'red' } as const

const compute = (answers: Answer[], model = scoringModel) => computeBrainIndex(profileQuestions, answers, model)
const complete = profiles.filter(profile => profile.expected.overall !== null)

describe('computeBrainIndex', () => {
  it.each(complete)('T-HU022-01 $id $name matches the expected result', (profile) => {
    const result = compute(profile.answers)

    expect(Math.abs(result.overall! - profile.expected.overall!)).toBeLessThanOrEqual(0.5)
    const level = (profile.discrepancy?.computed_level ?? profile.expected.level) as keyof typeof LEVELS
    expect(result.level).toBe(LEVELS[level])
    for (const area of scoringModel.areas) {
      const expected = profile.expected.areas![area.name]!
      expect(Math.abs(result.areas[area.code]!.score! - expected.score), area.name).toBeLessThanOrEqual(0.5)
      expect(result.areas[area.code]!.level, area.name).toBe(LEVELS[expected.level as keyof typeof LEVELS])
    }
    expect(raisedAlerts(profileQuestions, profile.answers, scoringModel).map(alert => alert.message).sort())
      .toEqual([...profile.expected.alerts].sort())
  })

  it('T-HU038-04 the profiles feed the index with their expected results', () => {
    expect(complete.length).toBeGreaterThanOrEqual(3)
    expect(complete.every(profile => compute(profile.answers).level !== null)).toBe(true)
  })

  it('returns the three subindices', () => {
    const { subindices } = compute(complete[0]!.answers)

    expect(Object.values(subindices).every(value => typeof value === 'number')).toBe(true)
    expect(Object.keys(subindices).sort()).toEqual(['brain_health', 'cognitive', 'functional'])
  })

  it('T-HU022-03 marks the result preliminary from the model or a missing weight', () => {
    const official = { ...scoringModel, preliminary: false }
    expect(compute(complete[0]!.answers, official).preliminary).toBe(false)

    const missing = { ...official, weights: { ...official.weights, MEM_001: null } }
    expect(compute(complete[0]!.answers, missing).preliminary).toBe(true)
  })

  it('T-HU022-04 gives no overall below the minimum completeness', () => {
    const incomplete = profiles.find(profile => profile.expected.overall === null)!
    const result = compute(incomplete.answers)

    expect(result.completeness).toBeLessThan(0.8)
    expect(result.overall).toBeNull()
    expect(result.level).toBeNull()

    const answers = complete[0]!.answers
    expect(compute(answers.slice(0, Math.ceil(answers.length * 0.85))).overall).not.toBeNull()
  })

  it('T-HU022-05 keeps the model version', () => {
    expect(compute(complete[0]!.answers).modelVersion).toBe(scoringModel.version)
  })

  it('T-HU022-06 ignores draft questions', () => {
    const answers = complete[0]!.answers
    const extreme = answers.map(answer => (answer.questionCode.startsWith('EMO_00') && answer.questionCode !== 'EMO_009' ? { ...answer, value: 'always' } : answer))
    const weighted = { ...scoringModel, weights: { ...scoringModel.weights, EMO_001: 3 } }

    expect(compute(extreme, weighted).overall).toBe(compute(answers, weighted).overall)
  })

  it('T-HU022-07 is deterministic', () => {
    expect(compute(complete[1]!.answers)).toEqual(compute(complete[1]!.answers))
  })
})
