import { describe, expect, it } from 'vitest'
import { classifyFactors, FACTOR_MAP } from '../../../shared/utils/factors'
import type { Answer, AnswerValue } from '../../../shared/types/assessment'
import { profileQuestions, scoringModel } from '../../fixtures/profiles'

const answers = (values: Record<string, AnswerValue>): Answer[] =>
  Object.entries(values).map(([questionCode, value]) => ({ questionCode, value, state: 'answered' }))

const classify = (values: Record<string, AnswerValue>, meds?: Array<{ name: string, cognitiveFlag: boolean }>) =>
  classifyFactors(answers(values), profileQuestions, scoringModel, meds)

describe('classifyFactors', () => {
  it('only maps questions that exist in Test 1', () => {
    const codes = new Set(profileQuestions.map(question => question.code))

    expect(Object.values(FACTOR_MAP).flatMap(factor => factor.questions).filter(code => !codes.has(code))).toEqual([])
  })

  it('T-HU021-01 puts each factor in its group', () => {
    const report = classify({ PHY_004: false, PHY_006: true, GEN_001: 'yes', COG_001: 'often' })

    expect(report.modifiable.map(factor => factor.code)).toEqual(['physical_inactivity'])
    expect(report.non_modifiable.map(factor => factor.code)).toEqual(['family_history'])
    expect(report.protective.map(factor => factor.code)).toEqual(['cognitive_activity'])
  })

  it('T-HU021-02 gives each factor a level and the answers behind it', () => {
    const [sleep] = classify({ SLP_002: 'always', SLP_003: 'often', SLP_004: 'always', SLP_007: true }).modifiable

    // SLP_004 (wakes up rested) protects, so it is not evidence of a sleep problem.
    expect(sleep).toEqual({ code: 'sleep', level: 'high', evidence: ['SLP_002', 'SLP_003', 'SLP_007'] })
  })

  it('counts the diagnosed conditions, not the readings', () => {
    const report = classify({ HIS_001: ['hipertension', 'diabetes', 'ansiedad'] })

    expect(report.modifiable).toEqual([
      { code: 'cardiometabolic', level: 'high', evidence: ['HIS_001'] },
      { code: 'emotional_health', level: 'medium', evidence: ['HIS_001'] },
    ])
  })

  it('T-HU021-04 shows blood pressure as information and never as a high factor', () => {
    const report = classify({ NUT_013: 160, NUT_014: 100 })

    expect([...report.modifiable, ...report.non_modifiable].filter(factor => factor.level === 'high')).toEqual([])
    expect(report.informative).toEqual([{ code: 'NUT_013', value: 160 }, { code: 'NUT_014', value: 100 }])
  })

  it('T-HU021-05 adds a medication review for a flagged medicine', () => {
    const report = classify({}, [{ name: 'x', cognitiveFlag: true }])

    expect(report.modifiable).toEqual([{ code: 'medication_review', level: 'medium', evidence: ['MED_002'] }])
    expect(classify({}, [{ name: 'y', cognitiveFlag: false }]).modifiable).toEqual([])
  })
})
