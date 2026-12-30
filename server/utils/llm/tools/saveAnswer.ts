import { validateAnswer } from '../../../../shared/utils/validateAnswer'
import { interpret } from '../../../../shared/utils/nlMapping'
import type { AnswerErrorCode } from '../../../../shared/utils/validateAnswer'
import type { AnswerValue, Locale } from '../../../../shared/types/assessment'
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

/**
 * HU017: whether the words of the patient support the value. `agree` also when they say nothing
 * this side can read.
 */
export function checkWords(question: ToolQuestion, value: AnswerValue, evidence: string, locale: Locale = 'es'): 'agree' | 'disagree' | 'needs_anchor' | 'needs_clarification' {
  const reading = interpret({
    type: question.type,
    options: question.options.map(option => ({ ...option, label: option.label ?? { es: option.value } })),
    examples: question.examples ?? [],
  }, evidence, locale)

  if (question.type === 'true_false' && reading.kind === 'clarify') return 'needs_clarification'
  if (question.type === 'numeric_scale' && reading.kind === 'anchor') return 'needs_anchor'
  if (reading.kind !== 'value') return 'agree'

  if (Array.isArray(value)) {
    // Only what was clearly mentioned and left out counts against it.
    const mentioned = (reading.value as string[]).filter(item => item !== 'otro' && item !== 'other')
    return mentioned.every(item => value.includes(item)) ? 'agree' : 'disagree'
  }
  return reading.value === value ? 'agree' : 'disagree'
}
