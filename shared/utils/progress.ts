import type { Answer } from '../types/assessment'
import { visibleQuestions } from './conditions'
import type { VisibilityQuestion } from './conditions'

// HU011 / HU032: whether an assessment can be finished.

/**
 * RF-03 (HU032): the required questions still pending. Only visible questions count, so one
 * hidden by its condition is never pending; an answer or "Prefer not to answer" resolves it.
 */
export function canFinish(questions: Array<VisibilityQuestion & { required: boolean }>, answers: Answer[]): { ok: true } | { ok: false, pending: string[] } {
  const resolved = new Set(answers
    .filter(answer => answer.state === 'declined' || (answer.state === 'answered' && answer.value !== null && answer.value !== ''))
    .map(answer => answer.questionCode))

  const pending = visibleQuestions(questions, answers)
    .filter(question => question.required && !resolved.has(question.code))
    .map(question => question.code)

  return pending.length ? { ok: false, pending } : { ok: true }
}

type PendingQuestion = VisibilityQuestion & { required: boolean }

/** RF-04: the first visible, required and unresolved question, in the order given; null if none. */
export function firstPending(questions: PendingQuestion[], answers: Answer[]): string | null {
  const result = canFinish(questions, answers)
  return result.ok ? null : result.pending[0] ?? null
}

/** RF-01: "Módulo 3 de 13": the position of the current section (1-based) and its percentage. */
export function sectionProgress(sections: unknown[], current: number): { current: number, total: number, percent: number } {
  const total = sections.length
  if (!total) return { current: 0, total: 0, percent: 0 }
  const position = Math.min(Math.max(current, 1), total)
  return { current: position, total, percent: Math.round((position / total) * 100) }
}
