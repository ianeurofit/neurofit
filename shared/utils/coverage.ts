import type { Answer, AssessmentStatus } from '../types/assessment'
import { visibleQuestions } from './conditions'
import type { VisibilityQuestion } from './conditions'
import { canFinish } from './progress'

// HU018: how much of the assessment is resolved, and when a conversation is over.

export interface SectionCoverage { sectionId: string, resolved: number, total: number }

type CoverageQuestion = VisibilityQuestion & { sectionId: string, required: boolean }

/**
 * RF-01: per section, the required questions resolved. Answered, declined and hidden by their
 * condition count as resolved; the optional ones never hold the conversation back.
 */
export function coverage(questions: CoverageQuestion[], answers: Answer[]): SectionCoverage[] {
  const check = canFinish(questions, answers)
  const pending = new Set(check.ok ? [] : check.pending)
  const sections = new Map<string, SectionCoverage>()
  for (const question of questions) {
    if (!question.required) continue
    const section = sections.get(question.sectionId) ?? { sectionId: question.sectionId, resolved: 0, total: 0 }
    section.total++
    if (!pending.has(question.code)) section.resolved++
    sections.set(question.sectionId, section)
  }
  return [...sections.values()]
}

export const isComplete = (sections: SectionCoverage[]) => sections.every(section => section.resolved === section.total)

/** RF-02: the questions the assistant still has to talk about: pending, or to be confirmed. */
export function openQuestions<Q extends { code: string, dependsOn?: VisibilityQuestion['dependsOn'] }>(questions: Q[], answers: Array<Answer & { needsConfirmation?: boolean }>): Q[] {
  const toConfirm = new Set(answers.filter(answer => answer.needsConfirmation).map(answer => answer.questionCode))
  const resolved = new Set(answers.filter(answer => answer.state === 'declined' || answer.state === 'answered').map(answer => answer.questionCode))
  const visible = new Set(visibleQuestions(questions.map(question => ({ code: question.code, dependsOn: question.dependsOn ?? null })), answers).map(question => question.code))
  return questions.filter(question => toConfirm.has(question.code) || (visible.has(question.code) && !resolved.has(question.code)))
}

/** RF-03: an explicit yes to the summary. Anything with a "no" or a "but" is not one. */
export function isConfirmation(text: string): boolean {
  const said = text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim()
  if (/\b(no|pero|cambia|cambiar|corrige|corregir|espera|but|change|wait|not)\b/.test(said)) return false
  return /^(si($|[,.!]| +(esta|todo|confirmo|claro|correcto|por favor|de acuerdo|adelante))|(claro|correcto|exacto|de acuerdo|esta bien|todo bien|todo correcto|confirmo|adelante|listo|yes|yeah|that's right|that is right|correct|confirmed|looks good|go ahead|ok|okay)\b)/.test(said)
}

/** RF-04: in progress and without activity for `days`. The database job applies the same rule. */
export function shouldAbandon(assessment: { status: AssessmentStatus, last_activity_at: string }, now: Date, days = 30): boolean {
  return assessment.status === 'in_progress' && now.getTime() - new Date(assessment.last_activity_at).getTime() > days * 86_400_000
}
