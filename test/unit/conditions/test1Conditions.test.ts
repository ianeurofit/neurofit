import { describe, expect, it } from 'vitest'
import { isVisible, visibleQuestions } from '../../../shared/utils/conditions'
import type { Answer, AnswerValue } from '../../../shared/types/assessment'
import { test1Questions } from '../../fixtures/test-1'

/** Answers keyed by code, as `isVisible` reads them. */
function answers(values: Record<string, AnswerValue>): Map<string, Answer> {
  return new Map(Object.entries(values).map(([questionCode, value]) => [questionCode, { questionCode, value, state: 'answered' }]))
}

const question = (code: string) => test1Questions.find(item => item.code === code)!
const visible = (code: string, values: Record<string, AnswerValue>) => isVisible(question(code), answers(values))
const visibleCodes = (values: Record<string, AnswerValue>) =>
  visibleQuestions(test1Questions, [...answers(values).values()]).map(item => item.code)

describe('Test 1 conditions (docs/test-1.md)', () => {
  it('T-HU032-01 DAT_010 shows when DAT_009 = false and hides when true', () => {
    expect(question('DAT_010').dependsOn).toEqual({ questionCode: 'DAT_009', op: 'eq', value: false })
    expect(visible('DAT_010', { DAT_009: false })).toBe(true)
    expect(visible('DAT_010', { DAT_009: true })).toBe(false)
    expect(visible('DAT_010', {})).toBe(false)
  })

  it('T-HU032-02 DAT_014 hides when DAT_013 = no_he_notado_cambios', () => {
    expect(question('DAT_014').dependsOn).toEqual({ questionCode: 'DAT_013', op: 'neq', value: 'no_he_notado_cambios' })
    expect(visible('DAT_014', { DAT_013: 'no_he_notado_cambios' })).toBe(false)
    expect(visible('DAT_014', { DAT_013: '1_2_anos' })).toBe(true)
  })

  it('T-HU032-03 GEN_002 and GEN_003 show when GEN_001 = yes and hide when no', () => {
    for (const code of ['GEN_002', 'GEN_003']) {
      expect(visible(code, { GEN_001: 'yes' })).toBe(true)
      expect(visible(code, { GEN_001: 'no' })).toBe(false)
      expect(visible(code, { GEN_001: 'unknown' })).toBe(false)
    }
  })

  it('T-HU032-04 MED_002, SUB_002 and SUB_004 follow MED_001, SUB_001 and SUB_003', () => {
    expect(visible('MED_002', { MED_001: true })).toBe(true)
    expect(visible('MED_002', { MED_001: false })).toBe(false)
    expect(visible('SUB_002', { SUB_001: false })).toBe(true)
    expect(visible('SUB_002', { SUB_001: true })).toBe(false)
    expect(visible('SUB_004', { SUB_003: true })).toBe(true)
    expect(visible('SUB_004', { SUB_003: false })).toBe(false)
  })

  it('T-HU032-05 FUNC_004 = needs_help and FUNC_011 = false: FUNC_011 and FUNC_013 visible, FUNC_012 hidden', () => {
    expect(question('FUNC_011').dependsOn).toMatchObject({ op: 'any_eq', value: 'needs_help' })
    expect(question('FUNC_011').dependsOn!.questionCodes).toHaveLength(10)

    const codes = visibleCodes({ FUNC_004: 'needs_help', FUNC_011: false })
    expect(codes).toContain('FUNC_011')
    expect(codes).toContain('FUNC_013')
    expect(codes).not.toContain('FUNC_012')
  })

  it('T-HU032-05 a question hidden by its condition hides the ones that depend on it (cascade)', () => {
    // FUNC_011 answered yes, but no activity needs help: FUNC_011 is hidden, so FUNC_012 too.
    const codes = visibleCodes({ FUNC_001: 'independent', FUNC_011: true })
    expect(codes).not.toContain('FUNC_011')
    expect(codes).not.toContain('FUNC_012')
    expect(visibleCodes({ FUNC_002: 'needs_help', FUNC_011: true })).toContain('FUNC_012')
  })

  it('HU032 CA-01 only the 10 conditional questions of docs/test-1.md have a condition', () => {
    expect(test1Questions.filter(item => item.dependsOn).map(item => item.code)).toEqual([
      'DAT_010', 'DAT_014', 'GEN_002', 'GEN_003', 'MED_002', 'SUB_002', 'SUB_004', 'FUNC_011', 'FUNC_012', 'FUNC_013',
    ])
    expect(visibleCodes({})).toHaveLength(124 - 10)
  })

  it('HU032 a declined answer does not open its dependents', () => {
    const declined = new Map<string, Answer>([['GEN_001', { questionCode: 'GEN_001', value: null, state: 'declined' }]])
    expect(isVisible(question('GEN_002'), declined)).toBe(false)
  })
})
