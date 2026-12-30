import type { ConversationalHint, HintExample, HintStatus, QuestionOption, QuestionType } from '../types/assessment'

// HU033: the conversational hint of each question — how the assistant (HU015) brings it up,
// with example phrases for scale questions (HU017) and a sensitive mark (CA-03).

export const HINT_STATUSES: readonly HintStatus[] = ['draft', 'approved']

/** RF-02: scale questions need 2–3 examples per language. */
export const HINT_EXAMPLES = { min: 2, max: 3 } as const

/** The answer values of the scales whose questions need examples (F5, FC and CMP5). */
const EXAMPLE_SCALES: readonly string[][] = [
  ['never', 'rarely', 'sometimes', 'often', 'always'],
  ['never', 'days_1_2', 'days_3_5', 'daily'],
  ['much_better', 'slightly_better', 'same', 'slightly_worse', 'much_worse'],
]

const LOCALES = ['es', 'en'] as const

/** RF-03: SUB_*, EMO_* and DAT_011 are introduced with tact and can be declined. */
export function isSensitive(code: string): boolean {
  return /^(SUB|EMO)_\d+$/.test(code) || code === 'DAT_011'
}

/** Whether the options of the question are those of F5, FC or CMP5. */
export function needsExamples(question: { type: QuestionType, options: QuestionOption[] }): boolean {
  if (question.type !== 'single_choice') return false
  const values = question.options.map(option => option.value).join(',')
  return EXAMPLE_SCALES.some(scale => scale.join(',') === values)
}

/** HU017 CA-07: what a phrase of a yes/no question may stand for. */
export const YES_NO_VALUES = ['yes', 'no', 'unclear'] as const

/** What `validateHint` needs to know about a question. */
export interface HintQuestion {
  code: string
  type: QuestionType
  options: QuestionOption[]
  conversational_hint: ConversationalHint | null
}

export interface HintError { field: string, code: string }

/**
 * RF-01, RF-02, RF-03: the problems of a hint, each on its field. Both languages are required;
 * scale questions need 2–3 examples per language whose values are options of the question;
 * sensitive questions need the sensitive mark.
 */
export function validateHint(question: HintQuestion): HintError[] {
  const hint = question.conversational_hint
  if (!hint) return [{ field: 'conversationalHint', code: 'missing_hint' }]

  const errors: HintError[] = []
  for (const locale of LOCALES) {
    if (!hint[locale]?.trim()) errors.push({ field: `conversationalHint.${locale}`, code: 'missing_locale' })
  }

  const examples = hint.examples ?? []
  const values = new Set<string>(question.type === 'true_false' ? YES_NO_VALUES : question.options.map(option => option.value))
  if (examples.some(example => !values.has(example.value))) errors.push({ field: 'conversationalHint.examples', code: 'invalid_example' })

  if (needsExamples(question)) {
    for (const locale of LOCALES) {
      const count = examples.filter(example => example.locale === locale).length
      if (count < HINT_EXAMPLES.min || count > HINT_EXAMPLES.max) errors.push({ field: `conversationalHint.examples.${locale}`, code: 'examples_count' })
    }
  }

  if (isSensitive(question.code) && hint.sensitive !== true) errors.push({ field: 'conversationalHint.sensitive', code: 'sensitive_required' })
  return errors
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

/** RF-01: the hint as stored — trimmed texts, valid examples, `sensitive` only when true — or null. */
export function normalizeHint(value: unknown): ConversationalHint | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const raw = value as Record<string, unknown>
  const es = text(raw.es)
  const en = text(raw.en)
  const examples: HintExample[] = (Array.isArray(raw.examples) ? raw.examples : [])
    .map((item: Record<string, unknown>) => ({ text: text(item?.text), locale: item?.locale as HintExample['locale'], value: text(item?.value) }))
    .filter(example => example.text && example.value && (LOCALES as readonly string[]).includes(example.locale))
  // Phrases alone are kept (HU017): approving still asks for both texts.
  if (!es && !en && !examples.length) return null

  return {
    es,
    ...(en ? { en } : {}),
    ...(raw.sensitive === true ? { sensitive: true } : {}),
    ...(examples.length ? { examples } : {}),
  }
}

export type HintUpdate =
  | { ok: true, hint: ConversationalHint | null, status: HintStatus }
  | { ok: false, errors: HintError[] }

/** CA-04: the body of `PATCH /api/admin/questions/:id/hint`. A draft may be incomplete; approving needs a valid hint. */
export function hintUpdate(body: unknown, question: Omit<HintQuestion, 'conversational_hint'>): HintUpdate {
  const raw = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>
  const status = (raw.status ?? 'draft') as HintStatus
  if (!HINT_STATUSES.includes(status)) return { ok: false, errors: [{ field: 'status', code: 'invalid_status' }] }

  const hint = normalizeHint(raw.conversationalHint)
  if (status === 'approved') {
    const errors = validateHint({ ...question, conversational_hint: hint })
    if (errors.length) return { ok: false, errors }
  }
  return { ok: true, hint, status }
}

// --- Form ------------------------------------------------------------------------------------

export interface HintFormState { es: string, en: string, examples: HintExample[], sensitive: boolean }

export function hintToForm(hint: ConversationalHint | null | undefined): HintFormState {
  return {
    es: hint?.es ?? '',
    en: hint?.en ?? '',
    examples: (hint?.examples ?? []).map(example => ({ ...example })),
    sensitive: hint?.sensitive === true,
  }
}

// --- docs/test-1-hints.md --------------------------------------------------------------------

export interface ParsedHint { line: number, code: string, status: HintStatus, hint: ConversationalHint | null }
export interface HintParseError { line: number, code: string, questionCode?: string }

const STATUS_WORDS: Record<string, HintStatus> = { borrador: 'draft', aprobada: 'approved' }
const BLOCK = /^###\s+([A-Z0-9_]+)\s*·/
const FIELD = /^-\s+\*\*(.+?):\*\*\s*(.*)$/
const EXAMPLE = /^\s+-\s*[«"“](.+)[»"”]\s*→\s*`([^`]+)`\s*$/

/**
 * Reads the hints document (format of docs/test-1-hints-ejemplo.md): one `### CODE · …` block
 * per question with Estado, Sensible, es, en, Ejemplos es / en. Review notes are not loaded.
 */
export function parseHintsMarkdown(md: string): { hints: ParsedHint[], errors: HintParseError[] } {
  const hints: ParsedHint[] = []
  const errors: HintParseError[] = []
  const seen = new Set<string>()
  let current: { line: number, code: string, status: HintStatus | null, es: string, en: string, sensitive: boolean, examples: HintExample[] } | null = null
  let examplesOf: 'es' | 'en' | null = null

  function close() {
    if (!current) return
    if (seen.has(current.code)) errors.push({ line: current.line, code: 'duplicate_code', questionCode: current.code })
    else if (!current.status) errors.push({ line: current.line, code: 'invalid_status', questionCode: current.code })
    else hints.push({ line: current.line, code: current.code, status: current.status, hint: normalizeHint(current) })
    seen.add(current.code)
    current = null
  }

  md.split(/\r?\n/).forEach((line, index) => {
    const block = line.match(BLOCK)
    if (block) {
      close()
      current = { line: index + 1, code: block[1]!, status: null, es: '', en: '', sensitive: false, examples: [] }
      examplesOf = null
      return
    }
    if (/^#{1,2}\s/.test(line)) {
      close()
      return
    }
    if (!current) return

    const example = line.match(EXAMPLE)
    if (example && examplesOf) {
      current.examples.push({ text: example[1]!.trim(), locale: examplesOf, value: example[2]!.trim() })
      return
    }

    const field = line.match(FIELD)
    if (!field) return
    const [, name, value] = field
    examplesOf = null
    switch (name!.trim().toLowerCase()) {
      case 'estado': current.status = STATUS_WORDS[value!.trim().toLowerCase()] ?? null
        break
      case 'sensible': current.sensitive = /^s[ií]$/i.test(value!.trim())
        break
      case 'es': current.es = value!.trim()
        break
      case 'en': current.en = value!.trim()
        break
      case 'ejemplos es': examplesOf = 'es'
        break
      case 'ejemplos en': examplesOf = 'en'
        break
    }
  })
  close()

  return { hints, errors }
}
