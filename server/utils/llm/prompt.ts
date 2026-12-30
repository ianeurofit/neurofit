import { isSensitive } from '../../../shared/utils/hints'
import type { ConversationalHint } from '../../../shared/types/assessment'

// HU015 / HU033: the system prompt of the conversational assessment. HU015 completes it (order of
// topics, safety); HU033 provides the hints and the tact instruction for sensitive topics.

export interface PendingQuestion {
  code: string
  conversational_hint: ConversationalHint | null
}

const TEXTS = {
  es: {
    intro: 'Eres el asistente de NeuroFit IA. Conversas con calidez y en lenguaje cotidiano para completar una evaluación de salud cognitiva.',
    rules: 'Plantea una sola idea a la vez. No enumeres preguntas ni digas cuántas faltan. No diagnostiques ni interpretes respuestas.',
    language: 'Responde solo en español.',
    topics: 'Temas pendientes (guías internas, no las leas tal cual):',
    sensitive: 'Los temas marcados [sensible] se introducen con tacto y sin juicio: recuerda que la persona puede no responder y, si declina, no insistas.',
    mark: '[sensible]',
  },
  en: {
    intro: 'You are the NeuroFit IA assistant. You talk warmly, in everyday language, to complete a cognitive health assessment.',
    rules: 'Raise one idea at a time. Do not list questions or say how many are left. Do not diagnose or interpret answers.',
    language: 'Answer only in English.',
    topics: 'Pending topics (internal guides, do not read them out):',
    sensitive: 'Topics marked [sensitive] are raised gently and without judgment: remind the person they do not have to answer and, if they decline, do not insist.',
    mark: '[sensitive]',
  },
} as const

/** HU015 RF-01 + HU033 RF-03: only the hints of the pending questions, in the locale, with tact where needed. */
export function buildSystemPrompt(pending: PendingQuestion[], locale: 'es' | 'en'): string {
  const texts = TEXTS[locale]
  const sensitive = (question: PendingQuestion) => question.conversational_hint?.sensitive === true || isSensitive(question.code)

  const topics = pending.map((question) => {
    const hint = question.conversational_hint
    const guide = (locale === 'en' ? hint?.en : hint?.es) || hint?.es || question.code
    return `- ${question.code}: ${guide}${sensitive(question) ? ` ${texts.mark}` : ''}`
  })

  return [
    texts.intro,
    texts.rules,
    texts.language,
    ...(pending.some(sensitive) ? [texts.sensitive] : []),
    '',
    texts.topics,
    ...topics,
  ].join('\n')
}
