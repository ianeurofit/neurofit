import type { AnswerValue, QuestionOption, QuestionType } from '../types/assessment'

// HU014 RF-02: the score an answer adds, from its question. Weights are not applied here
// (HU022): this is the raw score of the answer.

export interface ScorableQuestion { type: QuestionType, options: Array<Pick<QuestionOption, 'value' | 'score'>> }

const NUMERIC: QuestionType[] = ['numeric_scale', 'agreement', 'numeric_free']

/**
 * The score of the chosen option (single), the sum of the chosen ones (multiple), the number
 * itself (numeric), or null: free text, yes/no, options without score, and no value (declined).
 */
export function computeScore(question: ScorableQuestion, value: AnswerValue | null): number | null {
  if (value === null) return null
  const scoreOf = (chosen: string) => question.options.find(option => option.value === chosen)?.score ?? null

  if (question.type === 'single_choice') return typeof value === 'string' ? scoreOf(value) : null

  if (question.type === 'multiple_choice') {
    if (!Array.isArray(value)) return null
    const scores = value.map(scoreOf).filter((score): score is number => score !== null)
    return scores.length ? scores.reduce((sum, score) => sum + score, 0) : null
  }

  if (NUMERIC.includes(question.type)) return typeof value === 'number' && Number.isFinite(value) ? value : null
  return null
}
