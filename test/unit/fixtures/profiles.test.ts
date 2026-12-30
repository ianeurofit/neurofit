import { describe, expect, it } from 'vitest'
import { visibleQuestions } from '../../../shared/utils/conditions'
import { profileQuestions, profiles } from '../../fixtures/profiles'

describe('example profiles', () => {
  it.each(profiles.filter(profile => profile.expected.overall !== null))('T-HU038-01 $id answers every applicable question', (profile) => {
    const answered = new Set(profile.answers.map(answer => answer.questionCode))
    const missing = visibleQuestions(profileQuestions, profile.answers).filter(question => !answered.has(question.code))

    expect(missing.map(question => question.code)).toEqual([])
  })

  it('T-HU038-02 every complete profile expects areas, alerts and a level', () => {
    for (const profile of profiles) {
      expect(profile.expected.alerts).toBeDefined()
      expect(profile.expected.level).toBeTruthy()
      if (profile.expected.overall !== null) expect(Object.keys(profile.expected.areas!).length).toBeGreaterThan(0)
    }
  })
})
