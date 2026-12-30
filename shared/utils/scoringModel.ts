import type { AlertLevel, AlertRule, QuestionDirection } from '../types/assessment'

// HU022: the scoring model is one document (docs/modelo-test-1.json). Weights, thresholds,
// areas and alerts live there, so a new model is a new document and no code change.

export type Subindex = 'cognitive' | 'brain_health' | 'functional'

export const SUBINDICES: readonly Subindex[] = ['cognitive', 'brain_health', 'functional']

export interface ScoringArea { code: string, name: string, prefixes: string[], subindex: Subindex }

/** Upper bound of each level; above `orange` is red. */
export interface Thresholds { green: number, yellow: number, orange: number }

export type AnswerValues = { anySelectedExcept: string } | { values: Record<string, number> }

export interface ModelAlert { code: string, labels: string[], message: string }

export interface ScoringModel {
  version: string
  preliminary: boolean
  minCompleteness: number
  areas: ScoringArea[]
  weights: Record<string, number | null>
  thresholds: Record<string, Thresholds>
  overallThresholds: Thresholds
  answerValues: Record<string, AnswerValues>
  alerts: ModelAlert[]
  /** Lowest overall level when any alert is raised. */
  alertFloor: AlertLevel
  /** HU010: directions that replace the question's own. */
  directions: Record<string, QuestionDirection>
  /** HU010: alert rules per question, added to those of alert_rules. */
  rules: AlertRule[]
}

const LEVEL_NAMES: Record<string, AlertLevel> = { verde: 'green', amarillo: 'yellow', naranja: 'orange', rojo: 'red' }

/** Reads the document; throws one error listing every problem found. */
export function parseScoringModel(document: unknown): ScoringModel {
  const doc = (document ?? {}) as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  const errors: string[] = []
  const bounds = (name: string): Thresholds => {
    const found = doc.thresholds_upper_bound?.[name]
    const ok = found && found.green < found.yellow && found.yellow < found.orange
    if (!ok) errors.push(`thresholds_upper_bound["${name}"]: missing or not increasing`)
    return found
  }

  if (typeof doc.model_version !== 'string' || !doc.model_version) errors.push('model_version: missing')
  if (typeof doc.preliminary !== 'boolean') errors.push('preliminary: missing')
  const alertFloor = LEVEL_NAMES[doc.scoring?.alert_floor]
  if (!alertFloor) errors.push('scoring.alert_floor: unknown level')
  const minCompleteness = doc.scoring?.min_completeness
  if (!(minCompleteness >= 0 && minCompleteness <= 1)) errors.push('scoring.min_completeness: must be between 0 and 1')

  const weights: Record<string, number | null> = doc.weights ?? {}
  for (const [code, weight] of Object.entries(weights)) {
    if (weight !== null && !(typeof weight === 'number' && weight >= 0)) errors.push(`weights.${code}: must be null or 0 or more`)
  }

  const areas: ScoringArea[] = doc.areas ?? []
  if (!areas.length) errors.push('areas: missing')
  const thresholds: Record<string, Thresholds> = {}
  for (const area of areas) {
    if (!SUBINDICES.includes(area.subindex)) errors.push(`areas.${area.code}: unknown subindex`)
    thresholds[area.code] = bounds(area.name)
  }
  const overallThresholds = bounds(doc.overall_threshold)

  const alerts: ModelAlert[] = Object.entries<string>(doc.alert_answers ?? {}).map(([code, answers]) => {
    const message = doc.alert_messages?.[code]
    if (!message) errors.push(`alert_messages.${code}: missing`)
    return { code, labels: answers.split(',').map(label => label.trim()), message }
  })

  const answerValues: Record<string, AnswerValues> = {}
  for (const [code, value] of Object.entries<Record<string, any>>(doc.answer_values ?? {})) { // eslint-disable-line @typescript-eslint/no-explicit-any
    answerValues[code] = 'any_selected_except' in value ? { anySelectedExcept: value.any_selected_except } : { values: value as Record<string, number> }
  }

  const rules = Object.entries<Omit<AlertRule, 'code' | 'active'>>(doc.question_rules ?? {})
    .map(([code, rule]) => ({ code: `Q_${code}`, active: true, ...rule }))

  if (errors.length) throw new Error(`Invalid scoring model:\n${errors.join('\n')}`)

  return { version: doc.model_version, preliminary: doc.preliminary, minCompleteness, areas, weights, thresholds, overallThresholds, answerValues, alerts, alertFloor: alertFloor!, directions: doc.directions ?? {}, rules }
}
