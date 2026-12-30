import type { Alert, AlertLevel, Answer, LocalizedText } from '../types/assessment'
import { ALERT_LEVELS } from './alerts'
import { computeBrainIndex, itemValue, levelFor } from './brainIndex'
import type { IndexQuestion } from './brainIndex'
import { visibleQuestions } from './conditions'
import { assertNoDiagnosis, SAFE_TEXT } from './safety'
import type { ScoringModel } from './scoringModel'

// HU020: one finding per domain (the areas of the scoring model), with its traffic light and
// the answers behind it, and the alerts above them.

export interface DomainScore { score: number, evidence: string[] }
export interface Finding extends DomainScore { domain: string, level: AlertLevel }
export type Audience = 'patient' | 'evaluator'

/** From this signal (0 to 1) on, an answer is part of what explains its domain. */
const EVIDENCE_FROM = 0.5

export function domainScores(questions: IndexQuestion[], answers: Answer[], model: ScoringModel): Record<string, DomainScore> {
  const { areas } = computeBrainIndex(questions, answers, model)
  const visible = new Set(visibleQuestions(questions, answers).map(question => question.code))
  const given = new Map(answers.filter(answer => answer.state === 'answered').map(answer => [answer.questionCode, answer]))

  return Object.fromEntries(model.areas.flatMap((area) => {
    const score = areas[area.code]?.score
    if (score === null || score === undefined) return []
    const evidence = questions.filter((question) => {
      const answer = given.get(question.code)
      return answer && visible.has(question.code) && !question.isDraftContent && !!model.weights[question.code]
        && area.prefixes.includes(question.code.split('_')[0]!)
        && (itemValue(question, answer, model) ?? 0) >= EVIDENCE_FROM
    }).map(question => question.code)
    return [[area.code, { score, evidence }]]
  }))
}

export function buildFindings(scores: Record<string, DomainScore>, model: ScoringModel): Finding[] {
  return Object.entries(scores).map(([domain, { score, evidence }]) => ({
    domain, score, evidence, level: levelFor(score, model.thresholds[domain]!),
  }))
}

const rank = (level: AlertLevel) => ALERT_LEVELS.indexOf(level)

export type ResultItem = { kind: 'alert', alert: Alert } | { kind: 'finding', finding: Finding }

/** CA-05: alerts first, then findings; each block from the highest level down. */
export function sortFindings(findings: Finding[], alerts: Alert[]): ResultItem[] {
  return [
    ...[...alerts].sort((a, b) => rank(b.level) - rank(a.level)).map(alert => ({ kind: 'alert' as const, alert })),
    ...[...findings].sort((a, b) => rank(b.level) - rank(a.level)).map(finding => ({ kind: 'finding' as const, finding })),
  ]
}

/** CA-06: the translation key of a finding: plain words for the patient, detail for the evaluator. */
export function findingText(finding: Finding, audience: Audience): string {
  return `results.findings.${audience}.${finding.level}`
}

export const SAFE_AREA_TEXT: LocalizedText = SAFE_TEXT

/** CA-04: what the classification of the free text (GLO_001) may say; never a diagnosis. */
export function potentialArea(classification: { domain: string, text: string }): { domain: string, text: LocalizedText } {
  return {
    domain: classification.domain,
    text: assertNoDiagnosis(classification.text).safe ? { es: classification.text } : SAFE_AREA_TEXT,
  }
}
