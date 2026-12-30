import { describe, expect, it } from 'vitest'
import modelDocument from '../../../docs/modelo-test-1.json'
import { evaluateAlerts } from '../../../shared/utils/alerts'
import { applyScoringChange, bumpVersion, validateAlertRule, validateTemplate, validateWeight } from '../../../shared/utils/scoringConfig'
import { parseScoringModel } from '../../../shared/utils/scoringModel'

const yesNo = { type: 'true_false' as const, options: [] }

describe('scoring configuration', () => {
  it('T-HU010-01 accepts no weight or a weight of 0 or more', () => {
    expect(validateWeight(-1).valid).toBe(false)
    expect(validateWeight(null).valid).toBe(true)
    expect(validateWeight(2.5).valid).toBe(true)
    expect(validateWeight('2').valid).toBe(false)
    expect(validateWeight(Number.NaN).valid).toBe(false)
  })

  it('T-HU010-02 refuses an operator that does not fit the question type', () => {
    expect(validateAlertRule({ code: 'Q1', gte: 3 }, yesNo)).toEqual({ valid: false, code: 'incompatible_operator' })
    expect(validateAlertRule({ code: 'Q1', eq: true }, yesNo)).toEqual({ valid: true })
    expect(validateAlertRule({ code: 'Q1', eq: 'si' }, yesNo)).toEqual({ valid: false, code: 'incompatible_value' })
    const choice = { type: 'single_choice' as const, options: [{ value: 'a' }, { value: 'b' }] }
    expect(validateAlertRule({ code: 'Q1', in: ['a', 'b'] }, choice)).toEqual({ valid: true })
    expect(validateAlertRule({ code: 'Q1', in: ['z'] }, choice)).toEqual({ valid: false, code: 'incompatible_value' })
    expect(validateAlertRule({ code: 'Q1', gte: 3 }, { type: 'numeric_scale', options: [] })).toEqual({ valid: true })
  })

  it('T-HU010-03 bumps the version and keeps its suffix', () => {
    expect(bumpVersion('1.2.0', 'minor')).toBe('1.3.0')
    expect(bumpVersion('1.2.3', 'major')).toBe('2.0.0')
    expect(bumpVersion('0.0.0-simulacion', 'minor')).toBe('0.1.0-simulacion')
  })

  it('T-HU010-06 lists every problem of a template', () => {
    const text = { goal: 'Camina', action: 'Cada día' }
    const invalid = validateTemplate({ factor: 'sleep', horizonDays: 45, body: { es: text }, status: 'draft' })

    expect(invalid.errors).toHaveLength(2)
    expect(validateTemplate({ factor: 'sleep', horizonDays: 30, body: { es: text, en: text }, status: 'approved' })).toEqual({ valid: true, errors: [] })
  })

  it('a greater-than-or-equal rule raises its alert', () => {
    const rule = { code: 'R', level: 'orange' as const, message: { es: 'x' }, active: true, expression: { code: 'Q1', gte: 3 } }

    expect(evaluateAlerts([rule], [{ questionCode: 'Q1', value: 3, state: 'answered' }])).toHaveLength(1)
    expect(evaluateAlerts([rule], [{ questionCode: 'Q1', value: 2, state: 'answered' }])).toHaveLength(0)
  })

  it('a change edits a copy of the document: weight, direction and the rule that replaces the model alert', () => {
    const rule = { expression: { code: 'MEM_009', eq: 'siempre' }, level: 'red' as const, message: { es: 'Aviso' } }
    const next = applyScoringChange(modelDocument, 'MEM_009', { weight: 1, direction: 'neutral', rule })
    const model = parseScoringModel(next)

    expect(model.weights.MEM_009).toBe(1)
    expect(model.directions.MEM_009).toBe('neutral')
    expect(model.rules).toEqual([{ code: 'Q_MEM_009', active: true, ...rule }])
    expect(model.alerts.some(alert => alert.code === 'MEM_009')).toBe(false)
    expect(modelDocument.weights.MEM_009).toBe(3)
    expect(parseScoringModel(applyScoringChange(next, 'MEM_009', { rule: null })).rules).toEqual([])
  })
})
