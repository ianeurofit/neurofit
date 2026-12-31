import { isSensitive } from '../../../shared/utils/hints'
import { openQuestions } from '../../../shared/utils/coverage'
import type { Answer, Condition, ConversationalHint } from '../../../shared/types/assessment'

// HU015 / HU033: the system prompt of the conversational assessment. HU015 completes it (order of
// topics, safety); HU033 provides the hints and the tact instruction for sensitive topics.

export interface PendingQuestion {
  code: string
  conversational_hint: ConversationalHint | null
  dependsOn?: Condition | null
  /** What the model needs to give a valid value to `save_answer`. */
  type?: string
  options?: Array<{ value: string }>
}

const TEXTS = {
  es: {
    intro: 'Eres el asistente de NeuroFit IA. Conversas con calidez y en lenguaje cotidiano para completar una evaluación de salud cognitiva.',
    rules: 'Plantea una sola idea a la vez. No enumeres preguntas ni digas cuántas faltan. No diagnostiques, no interpretes respuestas ni prometas resultados.',
    tools: 'Guarda con save_answer cada cosa que la persona cuente, una llamada por tema, con sus propias palabras como evidencia. Nunca digas los códigos. Sigue el orden de la lista, salvo que la persona hable de otra cosa o pida cambiar de tema. Si quiere usar el formulario, dile que tiene el botón «Pasar al formulario».',
    language: 'Responde solo en español.',
    topics: 'Temas pendientes (guías internas, no las leas tal cual):',
    sensitive: 'Los temas marcados [sensible] se introducen con tacto y sin juicio: recuerda que la persona puede no responder y, si declina, no insistas.',
    mark: '[sensible]',
    confirm: '[confirmar]',
    done: 'No queda nada pendiente. Resume en pocas frases lo conversado y pregunta si está bien. Llama a finish_assessment solo cuando la persona lo confirme.',
  },
  en: {
    intro: 'You are the NeuroFit IA assistant. You talk warmly, in everyday language, to complete a cognitive health assessment.',
    rules: 'Raise one idea at a time. Do not list questions or say how many are left. Do not diagnose, interpret answers or promise results.',
    tools: 'Save with save_answer everything the person tells you, one call per topic, with their own words as evidence. Never say the codes. Follow the order of the list unless the person talks about something else or asks to change topic. If they want the form, tell them there is a "Switch to the form" button.',
    language: 'Answer only in English.',
    topics: 'Pending topics (internal guides, do not read them out):',
    sensitive: 'Topics marked [sensitive] are raised gently and without judgment: remind the person they do not have to answer and, if they decline, do not insist.',
    mark: '[sensitive]',
    confirm: '[confirm]',
    done: 'Nothing is pending. Sum up the conversation in a few sentences and ask whether it is right. Call finish_assessment only once the person confirms.',
  },
} as const

const FORMATS: Record<string, string> = { true_false: 'true | false', numeric_free: 'number', numeric_scale: 'number', agreement: '1-5', open_text: 'text' }

function format(question: PendingQuestion) {
  if (question.options?.length) return ` (${question.type === 'multiple_choice' ? 'list of ' : ''}${question.options.map(option => option.value).join(' | ')})`
  const value = FORMATS[question.type ?? '']
  return value ? ` (${value})` : ''
}

/** HU015 RF-02: the section of the last topic first (the codes are SECTION_NNN), then the order of the test. */
export function selectNextTopics(pending: Array<{ code: string }>, lastCodes: string[]): string[] {
  const section = (code: string) => code.split('_')[0]
  const current = lastCodes.length ? section(lastCodes.at(-1)!) : null
  const codes = pending.map(question => question.code)
  return [...codes.filter(code => section(code) === current), ...codes.filter(code => section(code) !== current)]
}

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
    return `- ${question.code}: ${guide}${format(question)}${sensitive(question) ? ` ${texts.mark}` : ''}${toConfirm.has(question.code) ? ` ${texts.confirm}` : ''}`
  })

  return [
    texts.intro,
    texts.rules,
    texts.tools,
    texts.language,
    ...(pending.some(sensitive) ? [texts.sensitive] : []),
    '',
    ...(topics.length ? [texts.topics, ...topics] : [texts.done]),
  ].join('\n')
}
