import { isSensitive } from '../../../shared/utils/hints'
import { openQuestions } from '../../../shared/utils/coverage'
import type { Answer, Condition, ConversationalHint } from '../../../shared/types/assessment'

// HU015 / HU033: the system prompt of the conversational assessment. HU015 completes it (order of
// topics, safety); HU033 provides the hints and the tact instruction for sensitive topics.

export interface PendingQuestion {
  code: string
  conversational_hint: ConversationalHint | null
  dependsOn?: Condition | null
}

const TEXTS = {
  es: {
    intro: 'Eres el asistente de NeuroFit IA. Conversas con calidez y en lenguaje cotidiano para completar una evaluación de salud cognitiva.',
    rules: 'Plantea una sola idea a la vez. No enumeres preguntas ni digas cuántas faltan. No diagnostiques ni interpretes respuestas.',
    language: 'Responde solo en español.',
    topics: 'Temas pendientes (guías internas, no las leas tal cual):',
    sensitive: 'Los temas marcados [sensible] se introducen con tacto y sin juicio: recuerda que la persona puede no responder y, si declina, no insistas.',
    mark: '[sensible]',
    confirm: '[confirmar]',
    done: 'No queda nada pendiente. Resume en pocas frases lo conversado y pregunta si está bien. Llama a finish_assessment solo cuando la persona lo confirme.',
  },
  en: {
    intro: 'You are the NeuroFit IA assistant. You talk warmly, in everyday language, to complete a cognitive health assessment.',
    rules: 'Raise one idea at a time. Do not list questions or say how many are left. Do not diagnose or interpret answers.',
    language: 'Answer only in English.',
    topics: 'Pending topics (internal guides, do not read them out):',
    sensitive: 'Topics marked [sensitive] are raised gently and without judgment: remind the person they do not have to answer and, if they decline, do not insist.',
    mark: '[sensitive]',
    confirm: '[confirm]',
    done: 'Nothing is pending. Sum up the conversation in a few sentences and ask whether it is right. Call finish_assessment only once the person confirms.',
  },
} as const

/**
 * HU015 RF-01 + HU033 RF-03: only the hints of the pending questions, in the locale, with tact
 * where needed. HU018 RF-02: what is resolved is left out, unless it has to be confirmed.
 */
export function buildSystemPrompt(questions: PendingQuestion[], locale: 'es' | 'en', answers: Array<Answer & { needsConfirmation?: boolean }> = []): string {
  const pending = openQuestions(questions, answers)
  const toConfirm = new Set(answers.filter(answer => answer.needsConfirmation).map(answer => answer.questionCode))
  const texts = TEXTS[locale]
  const sensitive = (question: PendingQuestion) => question.conversational_hint?.sensitive === true || isSensitive(question.code)

  const topics = pending.map((question) => {
    const hint = question.conversational_hint
    const guide = (locale === 'en' ? hint?.en : hint?.es) || hint?.es || question.code
    return `- ${question.code}: ${guide}${sensitive(question) ? ` ${texts.mark}` : ''}${toConfirm.has(question.code) ? ` ${texts.confirm}` : ''}`
  })

  return [
    texts.intro,
    texts.rules,
    texts.language,
    ...(pending.some(sensitive) ? [texts.sensitive] : []),
    '',
    ...(topics.length ? [texts.topics, ...topics] : [texts.done]),
  ].join('\n')
}
