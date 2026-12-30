import { validateAnswer } from '../../../../shared/utils/validateAnswer'
import type { AnswerErrorCode } from '../../../../shared/utils/validateAnswer'
import type { ToolQuestion } from './types'

/** HU016 CA-02: below this, the answer is stored as something to confirm. */
export const CONFIDENCE_THRESHOLD = 0.75

export interface SaveAnswerArgs { question_code: string, value: unknown, confidence: number, evidence: string }

export function decideSave(args: SaveAnswerArgs, question: ToolQuestion, threshold = CONFIDENCE_THRESHOLD): 'save' | 'confirm' | { reject: AnswerErrorCode } {
  const check = validateAnswer(question, args.value)
  if (!check.ok) return { reject: check.code }
  // Silence is not an answer: "prefers not to say" is `mark_not_answered`.
  if (check.value === null) return { reject: 'required' }
  return args.confidence >= threshold ? 'save' : 'confirm'
}
