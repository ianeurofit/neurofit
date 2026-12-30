import { describe, expect, it } from 'vitest'
import { evaluateAlerts } from '../../../shared/utils/alerts'
import type { Answer, AnswerValue, AlertRule } from '../../../shared/types/assessment'
import { newFunctionalLoss, rapidDecline, seededAlertRules } from '../../fixtures/alertRules'
import { test1Questions } from '../../fixtures/test-1'

const answered = (questionCode: string, value: AnswerValue): Answer => ({ questionCode, value, state: 'answered' })

/** FUNC_001..010 with the first `count` in "Necesita ayuda" and the rest independent. */
function activities(count: number): Answer[] {
  return Array.from({ length: 10 }, (_, index) =>
    answered(`FUNC_${String(index + 1).padStart(3, '0')}`, index < count ? 'needs_help' : 'independent'))
}

describe('evaluateAlerts', () => {
  it('T-HU036-01 DAT_014 = "Han empeorado rápidamente" raises an orange alert; "lentamente" raises none', () => {
    expect(evaluateAlerts(seededAlertRules, [answered('DAT_014', 'han_empeorado_rapidamente')]))
      .toEqual([{ code: 'RAPID_DECLINE', level: 'orange', message: rapidDecline.message }])

    expect(evaluateAlerts(seededAlertRules, [answered('DAT_014', 'han_empeorado_lentamente')])).toEqual([])
  })

  it('T-HU036-02 FUNC_011 = Sí with 1 activity needing help raises nothing; with 2 it raises an orange alert', () => {
    expect(evaluateAlerts(seededAlertRules, [answered('FUNC_011', true), ...activities(1)])).toEqual([])

    expect(evaluateAlerts(seededAlertRules, [answered('FUNC_011', true), ...activities(2)]))
      .toEqual([{ code: 'NEW_FUNCTIONAL_LOSS', level: 'orange', message: newFunctionalLoss.message }])
  })

  it('T-HU036-02 two activities needing help without FUNC_011 = Sí raise nothing', () => {
    expect(evaluateAlerts(seededAlertRules, [answered('FUNC_011', false), ...activities(3)])).toEqual([])
    expect(evaluateAlerts(seededAlertRules, activities(3))).toEqual([])
  })

  it('RF-01 an answer that was declined or does not apply never counts', () => {
    const answers: Answer[] = [
      { questionCode: 'DAT_014', value: 'han_empeorado_rapidamente', state: 'declined' },
      answered('FUNC_011', true),
      ...activities(1),
      { questionCode: 'FUNC_010', value: 'needs_help', state: 'not_applicable' },
    ]
    expect(evaluateAlerts(seededAlertRules, answers)).toEqual([])
  })

  it('RF-01 both rules fire together, in the order of the rules', () => {
    const alerts = evaluateAlerts(seededAlertRules, [answered('DAT_014', 'han_empeorado_rapidamente'), answered('FUNC_011', true), ...activities(2)])
    expect(alerts.map(alert => alert.code)).toEqual(['RAPID_DECLINE', 'NEW_FUNCTIONAL_LOSS'])
  })

  it('RF-01 understands any, in and multiple-choice answers, and skips inactive rules', () => {
    const rules: AlertRule[] = [
      { code: 'ANY', level: 'yellow', active: true, message: { es: 'a' }, expression: { any: [{ code: 'A', eq: 'x' }, { code: 'B', in: ['y', 'z'] }] } },
      { code: 'MULTI', level: 'red', active: true, message: { es: 'b' }, expression: { code: 'C', eq: 'k' } },
      { code: 'OFF', level: 'red', active: false, message: { es: 'c' }, expression: { code: 'A', eq: 'x' } },
    ]

    expect(evaluateAlerts(rules, [answered('B', 'z'), answered('C', ['j', 'k'])]).map(alert => alert.code)).toEqual(['ANY', 'MULTI'])
    expect(evaluateAlerts(rules, [answered('A', 'x')]).map(alert => alert.code)).toEqual(['ANY'])
    expect(evaluateAlerts(rules, [])).toEqual([])
  })

  it('RF-01 an expression it does not understand never raises an alert', () => {
    const rules = [{ code: 'BROKEN', level: 'red', active: true, message: { es: 'x' }, expression: { nope: 1 } }] as unknown as AlertRule[]
    expect(evaluateAlerts(rules, [answered('A', 'x')])).toEqual([])
    expect(evaluateAlerts([{ ...rapidDecline, expression: { all: [] } }], [])).toEqual([])
  })

  it('RF-02 the seeded rules read questions and option values that exist in docs/test-1.md', () => {
    const byCode = new Map(test1Questions.map(question => [question.code, question]))

    expect(byCode.get('DAT_014')?.options.map(option => option.value)).toContain('han_empeorado_rapidamente')
    expect(byCode.get('FUNC_011')?.type).toBe('true_false')
    for (let index = 1; index <= 10; index++) {
      expect(byCode.get(`FUNC_${String(index).padStart(3, '0')}`)?.options.map(option => option.value)).toContain('needs_help')
    }
  })
})
