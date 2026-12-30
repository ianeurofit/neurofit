import type { Alert, AlertExpression, AlertLevel, AlertRule, Answer, AnswerValue } from '../types/assessment'

/**
 * HU036: evaluates the alert rules of alert_rules against the answers of an assessment.
 * The rules and their thresholds come from the database; this module knows only the grammar.
 */

export const ALERT_LEVELS: readonly AlertLevel[] = ['green', 'yellow', 'orange', 'red']

type Answered = Map<string, AnswerValue>

/** A multiple-choice answer matches when it includes the value. */
function matches(answer: AnswerValue | undefined, value: AnswerValue): boolean {
  if (answer === undefined) return false
  if (Array.isArray(answer)) return Array.isArray(value) ? value.every(item => answer.includes(item)) : answer.includes(value as string)
  return answer === value
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** An expression it does not understand is false: a broken rule never raises an alert. */
function holds(expression: AlertExpression, answers: Answered): boolean {
  if (!isObject(expression)) return false
  if ('all' in expression) return Array.isArray(expression.all) && expression.all.length > 0 && expression.all.every(item => holds(item, answers))
  if ('any' in expression) return Array.isArray(expression.any) && expression.any.some(item => holds(item, answers))
  if ('count' in expression) {
    const { codes, value, gte } = expression.count ?? {}
    if (!Array.isArray(codes) || typeof gte !== 'number') return false
    return codes.filter(code => matches(answers.get(code), value)).length >= gte
  }
  if ('gte' in expression) {
    const answer = answers.get(expression.code)
    return typeof answer === 'number' && answer >= expression.gte
  }
  if ('eq' in expression) return matches(answers.get(expression.code), expression.eq)
  if ('in' in expression) return Array.isArray(expression.in) && expression.in.some(value => matches(answers.get(expression.code), value))
  return false
}

/** RF-01: the active alerts, in the order of the rules. Only answered questions count. */
export function evaluateAlerts(rules: AlertRule[], answers: Answer[]): Alert[] {
  const answered: Answered = new Map(answers
    .filter(answer => answer.state === 'answered' && answer.value !== null)
    .map(answer => [answer.questionCode, answer.value as AnswerValue]))

  return rules
    .filter(rule => rule.active && holds(rule.expression, answered))
    .map(rule => ({ code: rule.code, level: rule.level, message: rule.message }))
}

/** RF-03: the highest level of the alerts; green when there is none. */
export function maxLevel(alerts: Alert[]): AlertLevel {
  return alerts.reduce<AlertLevel>(
    (max, alert) => (ALERT_LEVELS.indexOf(alert.level) > ALERT_LEVELS.indexOf(max) ? alert.level : max),
    'green',
  )
}

/** HU036 CA-03: an alert as the evaluator panel lists it, with the patient it belongs to. */
export type EvaluatorAlert = Alert & { patientName?: string | null, assessedAt?: string | null }
