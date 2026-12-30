import type { AlertLevel, Answer, Condition, QuestionDirection, QuestionOption, QuestionType } from '../types/assessment'
import { visibleQuestions } from './conditions'
import { SUBINDICES } from './scoringModel'
import type { ModelAlert, ScoringArea, ScoringModel, Subindex, Thresholds } from './scoringModel'

// HU022: the Brain Intelligence index. 0 to 100, higher means more signals.

export interface IndexQuestion {
  code: string
  type: QuestionType
  direction: QuestionDirection
  required: boolean
  options: QuestionOption[]
  dependsOn: Condition | null
  active?: boolean
  isDraftContent?: boolean
}

export interface AreaScore { score: number | null, level: AlertLevel | null }

export interface BrainIndex {
  overall: number | null
  level: AlertLevel | null
  areas: Record<string, AreaScore>
  subindices: Record<Subindex, number | null>
  completeness: number
  preliminary: boolean
  modelVersion: string
}

const LEVELS: AlertLevel[] = ['green', 'yellow', 'orange', 'red']

export function levelFor(score: number, bounds: Thresholds): AlertLevel {
  if (score <= bounds.green) return 'green'
  if (score <= bounds.yellow) return 'yellow'
  return score <= bounds.orange ? 'orange' : 'red'
}

/** The answer as a signal from 0 (none) to 1 (strongest), or null when it cannot be scored. */
export function itemValue(question: IndexQuestion, answer: Answer, model: ScoringModel): number | null {
  const value = answer.value
  if (value === null) return null

  const override = model.answerValues[question.code]
  if (override && 'anySelectedExcept' in override) {
    const chosen = Array.isArray(value) ? value : [value]
    return chosen.some(option => option !== override.anySelectedExcept) ? 1 : 0
  }
  // Values written in the model are already oriented: no inversion.
  if (override) return typeof value === 'string' ? override.values[value] ?? null : null

  const oriented = (item: number) => (question.direction === 'higher_is_protective' ? 1 - item : item)
  if (typeof value === 'boolean') return oriented(value ? 1 : 0)

  const max = Math.max(0, ...question.options.map(option => option.score ?? 0))
  const score = question.options.find(option => option.value === value)?.score
  return max > 0 && typeof score === 'number' ? oriented(score / max) : null
}

function areaOf(code: string, areas: ScoringArea[]) {
  return areas.find(area => area.prefixes.includes(code.split('_')[0]!))
}

function answered(answers: Answer[]) {
  return new Map(answers.filter(answer => answer.state === 'answered').map(answer => [answer.questionCode, answer]))
}

export function computeBrainIndex(questions: IndexQuestion[], answers: Answer[], model: ScoringModel): BrainIndex {
  const visible = new Set(visibleQuestions(questions, answers).map(question => question.code))
  const given = answered(answers)
  const resolved = new Set(answers.filter(answer => answer.state !== 'not_applicable').map(answer => answer.questionCode))

  const required = questions.filter(question => question.required && visible.has(question.code))
  const completeness = required.length ? required.filter(question => resolved.has(question.code)).length / required.length : 0

  const items: Array<{ area: ScoringArea, weight: number, value: number }> = []
  let missingWeight = false
  for (const question of questions) {
    const area = areaOf(question.code, model.areas)
    if (!area || question.isDraftContent || question.active === false) continue
    const weight = model.weights[question.code]
    if (weight === null || weight === undefined) {
      missingWeight = true
      continue
    }
    if (weight === 0) continue

    // A question hidden by its condition is no signal (0); one left unanswered does not count.
    const answer = given.get(question.code)
    const value = !visible.has(question.code) ? 0 : answer ? itemValue(question, answer, model) : null
    if (value !== null) items.push({ area, weight, value })
  }

  const score = (chosen: typeof items) => {
    const total = chosen.reduce((sum, item) => sum + item.weight, 0)
    return total ? (100 * chosen.reduce((sum, item) => sum + item.weight * item.value, 0)) / total : null
  }

  const areas: Record<string, AreaScore> = {}
  for (const area of model.areas) {
    const value = score(items.filter(item => item.area.code === area.code))
    areas[area.code] = { score: value, level: value === null ? null : levelFor(value, model.thresholds[area.code]!) }
  }

  const overall = completeness < model.minCompleteness ? null : score(items)
  let level = overall === null ? null : levelFor(overall, model.overallThresholds)
  if (level && raisedAlerts(questions, answers, model).length && LEVELS.indexOf(level) < LEVELS.indexOf(model.alertFloor)) level = model.alertFloor

  const subindices = Object.fromEntries(SUBINDICES.map(subindex => [subindex, score(items.filter(item => item.area.subindex === subindex))])) as BrainIndex['subindices']

  return { overall, level, areas, subindices, completeness, preliminary: model.preliminary || missingWeight, modelVersion: model.version }
}

/** The alerts of the model that the visible answers raise, one per message. */
export function raisedAlerts(questions: IndexQuestion[], answers: Answer[], model: ScoringModel): ModelAlert[] {
  const visible = new Set(visibleQuestions(questions, answers).map(question => question.code))
  const byCode = new Map(questions.map(question => [question.code, question]))
  const given = answered(answers)

  const raised = model.alerts.filter((alert) => {
    const question = byCode.get(alert.code)
    const value = given.get(alert.code)?.value
    if (!question || !visible.has(alert.code) || value === undefined || value === null) return false
    if (typeof value === 'boolean') return alert.labels.includes(value ? 'Sí' : 'No')

    const chosen = Array.isArray(value) ? value : [value]
    // The sheet may shorten a label: "Han empeorado rápidamente" starts the option's label.
    return question.options.some(option => chosen.includes(option.value) && alert.labels.some(label => option.label.es.startsWith(label)))
  })
  return [...new Map(raised.map(alert => [alert.message, alert])).values()]
}
