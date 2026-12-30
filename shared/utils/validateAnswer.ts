import type { AnswerValue, Locale, QuestionOption, QuestionType } from '../types/assessment'
import { localize } from './i18n'

// HU013 / HU032: answers of choice questions.

/**
 * RF-05 (HU032): the selection of a multiple choice question after clicking an option. A marked
 * option is unmarked; an exclusive option ("Ninguna") replaces everything; any other option
 * drops the exclusive ones.
 */
export function applyExclusive(selected: string[], clicked: string, exclusive: string[]): string[] {
  if (selected.includes(clicked)) return selected.filter(value => value !== clicked)
  if (exclusive.includes(clicked)) return [clicked]
  return [...selected.filter(value => !exclusive.includes(value)), clicked]
}

// --- HU013: validation of one answer, in the client and again on the server ----------------

export type AnswerErrorCode = 'required' | 'out_of_range' | 'unknown_option' | 'exclusive_conflict' | 'too_long' | 'wrong_type'

export type AnswerValidation = { ok: true, value: AnswerValue | null } | { ok: false, code: AnswerErrorCode }

/** What validating an answer needs from its question. */
export interface AnswerQuestion {
  type: QuestionType
  config: Record<string, unknown>
  options: Array<Pick<QuestionOption, 'value' | 'isExclusive'>>
  required: boolean
}

/** specs §5: the default range of each numeric type, used when `config` does not set one. */
const NUMERIC_RANGE: Partial<Record<QuestionType, { min?: number, max?: number, integer: boolean }>> = {
  numeric_scale: { min: 1, max: 10, integer: true },
  agreement: { min: 1, max: 5, integer: true },
  numeric_free: { integer: false },
}

const DEFAULT_MAX_LENGTH = 1000

const numberIn = (config: Record<string, unknown>, key: string) => (typeof config[key] === 'number' ? config[key] as number : undefined)

/** The exclusive options of a multiple choice question: marked on the option or listed in config. */
export function exclusiveValues(question: Pick<AnswerQuestion, 'config' | 'options'>): string[] {
  const configured = question.config.exclusiveValues
  const listed = Array.isArray(configured) ? configured.map(String) : []
  return [...new Set([...listed, ...question.options.filter(option => option.isExclusive).map(option => option.value)])]
}

/** The range a numeric question accepts (for the messages of the UI). */
export function numericRange(question: Pick<AnswerQuestion, 'type' | 'config'>): { min?: number, max?: number } {
  const range = NUMERIC_RANGE[question.type]
  return { min: numberIn(question.config, 'min') ?? range?.min, max: numberIn(question.config, 'max') ?? range?.max }
}

export const maxLengthOf = (question: Pick<AnswerQuestion, 'config'>) => numberIn(question.config, 'maxLength') ?? DEFAULT_MAX_LENGTH

/**
 * RF-01…RF-03: checks one answer against its question and returns the value to store (text
 * trimmed, repeated options removed) or the error code, an i18n key `errors.answer.<code>`.
 * An empty answer is `required` in a required question and `null` otherwise.
 */
export function validateAnswer(question: AnswerQuestion, raw: unknown): AnswerValidation {
  const value = typeof raw === 'string' && question.type === 'open_text' ? raw.trim() : raw
  const empty = value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)
  if (empty) return question.required ? { ok: false, code: 'required' } : { ok: true, value: null }

  const known = new Set(question.options.map(option => option.value))

  switch (question.type) {
    case 'single_choice':
      if (typeof value !== 'string') return { ok: false, code: 'wrong_type' }
      return known.has(value) ? { ok: true, value } : { ok: false, code: 'unknown_option' }

    case 'multiple_choice': {
      if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) return { ok: false, code: 'wrong_type' }
      const chosen = [...new Set(value as string[])]
      if (chosen.some(item => !known.has(item))) return { ok: false, code: 'unknown_option' }
      const exclusive = exclusiveValues(question)
      if (chosen.length > 1 && chosen.some(item => exclusive.includes(item))) return { ok: false, code: 'exclusive_conflict' }
      return { ok: true, value: chosen }
    }

    case 'true_false':
      return typeof value === 'boolean' ? { ok: true, value } : { ok: false, code: 'wrong_type' }

    case 'open_text':
      if (typeof value !== 'string') return { ok: false, code: 'wrong_type' }
      return value.length > maxLengthOf(question) ? { ok: false, code: 'too_long' } : { ok: true, value }

    default: {
      const range = NUMERIC_RANGE[question.type]
      if (typeof value !== 'number' || !Number.isFinite(value) || (range?.integer && !Number.isInteger(value))) {
        return { ok: false, code: 'wrong_type' }
      }
      const { min, max } = numericRange(question)
      if ((min !== undefined && value < min) || (max !== undefined && value > max)) return { ok: false, code: 'out_of_range' }
      return { ok: true, value }
    }
  }
}

/**
 * HU013: the i18n key `errors.answer.<code>` of an error and its parameters (the range, the
 * length limit or the exclusive option), so every control explains what it accepts.
 */
export function answerErrorMessage(
  code: string,
  question: Pick<AnswerQuestion, 'type' | 'config'> & { options: Array<Pick<QuestionOption, 'value' | 'isExclusive'> & { label?: QuestionOption['label'] }> },
  locale: Locale,
): { key: string, params: Record<string, string | number> } {
  if (code === 'out_of_range') {
    const { min, max } = numericRange(question)
    if (min !== undefined && max !== undefined) return { key: 'errors.answer.out_of_range', params: { min, max } }
    if (min !== undefined) return { key: 'errors.answer.out_of_range_min', params: { min } }
    if (max !== undefined) return { key: 'errors.answer.out_of_range_max', params: { max } }
  }
  if (code === 'too_long') return { key: 'errors.answer.too_long', params: { max: maxLengthOf(question) } }
  if (code === 'exclusive_conflict') {
    const exclusive = exclusiveValues(question)[0]
    const option = question.options.find(item => item.value === exclusive)
    return { key: 'errors.answer.exclusive_conflict', params: { option: option?.label ? localize(option.label, locale) : exclusive ?? '' } }
  }
  return { key: `errors.answer.${code}`, params: {} }
}
