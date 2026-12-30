import { evaluateAlerts, maxLevel } from '../../shared/utils/alerts'
import type { EvaluatorAlert } from '../../shared/utils/alerts'
import { computeBrainIndex, raisedAlerts } from '../../shared/utils/brainIndex'
import type { BrainIndex, IndexQuestion } from '../../shared/utils/brainIndex'
import { buildRiskFactors } from '../../shared/utils/factors'
import type { Factor, RiskFactors } from '../../shared/utils/factors'
import { buildFindings, domainScores } from '../../shared/utils/findings'
import type { Audience, Finding } from '../../shared/utils/findings'
import { buildPlan, reminderDates } from '../../shared/utils/plan'
import type { RecommendationPlan, Template } from '../../shared/utils/plan'
import type { ScoringModel } from '../../shared/utils/scoringModel'
import type { Alert, AlertLevel, AlertRule, Answer } from '../../shared/types/assessment'
import { answerError } from './answers'
import { hasScoringModel } from './scoringModel'

// HU020: what `POST` and `GET /api/assessments/:id/results` do, apart from Supabase.

export interface StoredResult {
  findings: { areas: Finding[], alerts: Alert[] }
  risk_factors: RiskFactors
  brain_index: BrainIndex
  recommendation_plan: RecommendationPlan | null
  alert_level: AlertLevel
  completeness: number
  model_version: string
}

export interface ResultView {
  generatedAt: string
  audience: Audience
  index: BrainIndex
  findings: Finding[]
  alerts: Alert[]
  factors: RiskFactors
}

/** The question codes an alert expression reads. */
function codesOf(expression: unknown): string[] {
  if (Array.isArray(expression)) return expression.flatMap(codesOf)
  if (typeof expression !== 'object' || expression === null) return []
  return Object.entries(expression).flatMap(([key, value]) => {
    if (key === 'code') return [String(value)]
    if (key === 'codes') return (value as unknown[]).map(String)
    return codesOf(value)
  })
}

export function buildResult(questions: IndexQuestion[], answers: Answer[], rules: AlertRule[], model: ScoringModel, templates: Template[] = []): StoredResult {
  // HU010: what the published model says about a question wins over the questionnaire.
  questions = questions.map(question => ({ ...question, direction: model.directions[question.code] ?? question.direction }))
  rules = [...rules, ...model.rules]
  const index = computeBrainIndex(questions, answers, model)
  const fromRules = evaluateAlerts(rules, answers)
  // HU036 rules come first: the model does not repeat an alert about the same question.
  const covered = new Set(rules.filter(rule => fromRules.some(alert => alert.code === rule.code)).flatMap(rule => codesOf(rule.expression)))
  const fromModel = raisedAlerts(questions, answers, model)
    .filter(alert => !covered.has(alert.code))
    .map(alert => ({ code: `MODEL_${alert.code}`, level: model.alertFloor, message: { es: alert.message } }))
  const alerts: Alert[] = [...fromRules, ...fromModel]
  const worst = maxLevel(alerts)
  const factors = buildRiskFactors(answers, questions, model, index)
  const level = index.level ? maxLevel([...alerts, { code: 'INDEX', level: index.level, message: { es: '' } }]) : worst

  return {
    findings: { areas: buildFindings(domainScores(questions, answers, model), model), alerts },
    risk_factors: factors,
    brain_index: index,
    recommendation_plan: buildPlan(factors.future_risk.modifiable, templates, level),
    alert_level: level,
    completeness: index.completeness,
    model_version: index.modelVersion,
  }
}

export interface ResultDeps {
  /** Read with the caller's session: null when they may not see the assessment. */
  loadAssessment: (id: string) => Promise<{ status: string, testCode: string, testId: string } | null>
  latest: (id: string) => Promise<{ model_version: string } | null>
  loadInputs: (id: string, testId: string) => Promise<{ questions: IndexQuestion[], answers: Answer[], rules: AlertRule[], templates?: Template[] }>
  insert: (id: string, result: StoredResult) => Promise<void>
  /** HU023 CA-04: does nothing when the assessment already has reminders. */
  scheduleReminders: (id: string, dates: Date[]) => Promise<void>
}

/** Computes the result of a completed assessment; asking again with the same model adds nothing. */
export async function generateResult(deps: ResultDeps, id: string, model: ScoringModel): Promise<{ created: boolean }> {
  const assessment = await deps.loadAssessment(id)
  if (!assessment) answerError(404, 'assessment_not_found')
  if (assessment.status !== 'completed') answerError(409, 'assessment_not_completed')
  if (!hasScoringModel(assessment.testCode)) answerError(422, 'no_scoring_model')
  if ((await deps.latest(id))?.model_version === model.version) return { created: false }

  const { questions, answers, rules, templates } = await deps.loadInputs(id, assessment.testId)
  await deps.insert(id, buildResult(questions, answers, rules, model, templates))
  await deps.scheduleReminders(id, reminderDates(new Date()))
  return { created: true }
}

/** HU010 CA-04: a new result with the version in force; the previous one stays. */
export async function recalculateResult(deps: ResultDeps, id: string, model: ScoringModel): Promise<{ created: boolean }> {
  if (!await deps.latest(id)) answerError(404, 'results_not_found')
  return generateResult(deps, id, model)
}

/** CA-03: the patient gets no question codes behind findings and factors. */
export function presentResult(row: StoredResult & { generated_at: string }, audience: Audience): ResultView {
  const detailed = audience === 'evaluator'
  const hide = <T extends { evidence: string[] }>(items: T[]) => (detailed ? items : items.map(item => ({ ...item, evidence: [] })))
  const { future_risk: risk } = row.risk_factors

  return {
    generatedAt: row.generated_at,
    audience,
    index: row.brain_index,
    findings: hide(row.findings.areas),
    alerts: row.findings.alerts,
    factors: {
      cognitive_signals: row.risk_factors.cognitive_signals,
      future_risk: {
        modifiable: hide<Factor>(risk.modifiable),
        non_modifiable: hide<Factor>(risk.non_modifiable),
        protective: hide<Factor>(risk.protective),
        informative: risk.informative,
      },
    },
  }
}

export interface AlertRow {
  assessment_id: string
  patientName: string | null
  generated_at: string
  findings: { alerts?: Alert[] }
}

/** HU036 CA-03: rows newest first; only the latest result of each assessment counts. */
export function listAlerts(rows: AlertRow[]): EvaluatorAlert[] {
  const latest = new Map<string, AlertRow>()
  for (const row of rows) if (!latest.has(row.assessment_id)) latest.set(row.assessment_id, row)

  const rank = ['green', 'yellow', 'orange', 'red']
  return [...latest.values()]
    .flatMap(row => (row.findings.alerts ?? []).map(alert => ({ ...alert, patientName: row.patientName, assessedAt: row.generated_at })))
    .sort((a, b) => rank.indexOf(b.level) - rank.indexOf(a.level))
}
