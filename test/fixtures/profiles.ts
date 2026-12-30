import { readFileSync } from 'node:fs'
import { visibleQuestions } from '../../shared/utils/conditions'
import { parseScoringModel } from '../../shared/utils/scoringModel'
import type { Answer, AnswerValue } from '../../shared/types/assessment'
import { test1Questions } from './test-1'

// HU038: the example patients of docs/modelo-test-1.json turned into real Test 1 answers.
// Replacing that document replaces the model and these profiles: nothing is written by hand here.

export const modelDocument = JSON.parse(readFileSync(new URL('../../docs/modelo-test-1.json', import.meta.url), 'utf8'))

export const scoringModel = parseScoringModel(modelDocument)

export const profileQuestions = test1Questions.map(question => ({
  code: question.code,
  type: question.type!,
  direction: question.direction,
  required: question.required,
  options: question.options,
  dependsOn: question.dependsOn ?? null,
  isDraftContent: question.isDraftContent,
}))

type ProfileQuestion = typeof profileQuestions[number]

/** The answer whose value is closest to `risk` (0 = no signal, 1 = strongest signal). */
function answerFor(question: ProfileQuestion, risk: number): AnswerValue {
  const oriented = question.direction === 'higher_is_protective' ? 1 - risk : risk
  const override = scoringModel.answerValues[question.code]

  if (override && 'anySelectedExcept' in override) {
    const none = override.anySelectedExcept
    return [risk > 0 ? question.options.find(option => option.value !== none)!.value : none]
  }
  if (override) return closest(Object.entries(override.values), risk)
  if (question.type === 'true_false') return oriented >= 0.5

  const max = Math.max(0, ...question.options.map(option => option.score ?? 0))
  if (max > 0) return closest(question.options.map(option => [option.value, (option.score ?? 0) / max]), oriented)

  // Unweighted questions (profile data): any valid answer does.
  if (question.type === 'numeric_free' || question.type === 'numeric_scale' || question.type === 'agreement') return 5
  if (question.type === 'open_text') return 'ejemplo'
  const first = question.options[0]!.value
  return question.type === 'multiple_choice' ? [first] : first
}

function closest(entries: Array<[string, number]>, target: number): string {
  return entries.reduce((best, entry) => (Math.abs(entry[1] - target) < Math.abs(best[1] - target) ? entry : best))[0]
}

/** An alert answer of the document ("A menudo, Siempre", "Sí") as a stored value. */
function alertValue(question: ProfileQuestion): AnswerValue {
  const value = scoringModel.alerts.find(alert => alert.code === question.code)!.labels[0]!
  if (question.type === 'true_false') return value === 'Sí'
  const option = question.options.find(candidate => candidate.label.es.startsWith(value))!
  return question.type === 'multiple_choice' ? [option.value] : option.value
}

function buildAnswers(profile: { answers_risk_0_to_1: Record<string, number>, incomplete: boolean, expected: { alerts: string[] } }): Answer[] {
  const risks = profile.answers_risk_0_to_1
  const answers: Answer[] = profileQuestions.map((question) => {
    let value = answerFor(question, risks[question.code] ?? 0)
    // Alert questions without weight (DAT_014) are not in the profile values.
    const alert = scoringModel.alerts.find(item => item.code === question.code)
    if (alert && risks[question.code] === undefined && profile.expected.alerts.includes(alert.message)) value = alertValue(question)
    return { questionCode: question.code, value, state: 'answered' }
  })
  const visible = new Set(visibleQuestions(profileQuestions, answers).map(question => question.code))
  const shown = answers.filter(answer => visible.has(answer.questionCode))
  // An abandoned test: only the first 60 % was answered.
  return profile.incomplete ? shown.slice(0, Math.floor(shown.length * 0.6)) : shown
}

export interface Profile {
  id: string
  name: string
  answers: Answer[]
  expected: {
    areas: Record<string, { score: number, level: string }> | null
    overall: number | null
    level: string
    alerts: string[]
    recommendation: string
  }
  discrepancy?: { computed_level: string, note: string }
}

export const profiles: Profile[] = modelDocument.profiles.map((profile: Parameters<typeof buildAnswers>[0] & Profile) => ({
  id: profile.id,
  name: profile.name,
  answers: buildAnswers(profile),
  expected: profile.expected,
  discrepancy: profile.discrepancy,
}))
