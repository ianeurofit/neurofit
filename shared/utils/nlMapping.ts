import type { AnswerValue, HintExample, Locale, QuestionOption, QuestionType } from '../types/assessment'
import * as en from './nlMapping/en'
import * as es from './nlMapping/es'

// HU017: everyday words → the values of each type of question. It only verifies what the model
// proposes (and feeds the phrase tester); when in doubt it says nothing.

export interface Mapped<T> { value: T, confidence: number }

const dictionaries = { es, en }
/** The active language first, then the other: people mix them. */
const inOrder = (locale: Locale) => (locale === 'en' ? [en, es] : [es, en])

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/’/g, '\'').replace(/\s+/g, ' ').trim()
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const wordsOf = (phrase: string) => new RegExp(`(?<![\\p{L}\\d])${escape(phrase)}(?![\\p{L}\\d])`, 'gu')

/** The one value the text mentions; the longest phrases first, so "casi nunca" is not "nunca". */
function oneOf(text: string, dictionary: Record<string, string[]>): string | null {
  let rest = plain(text)
  if (/\b(no siempre|not always)\b/.test(rest)) return null
  const phrases = Object.entries(dictionary).flatMap(([value, list]) => list.map(phrase => ({ value, phrase })))
    .sort((a, b) => b.phrase.length - a.phrase.length)

  const found = new Set<string>()
  for (const { value, phrase } of phrases) {
    const next = rest.replace(wordsOf(phrase), '|')
    if (next !== rest) found.add(value)
    rest = next
  }
  return found.size === 1 ? [...found][0]! : null
}

const SCALES: Array<{ values: string[], key: 'FREQUENCY' | 'DAYS' | 'COMPARISON' }> = [
  { values: ['never', 'rarely', 'sometimes', 'often', 'always'], key: 'FREQUENCY' },
  { values: ['never', 'days_1_2', 'days_3_5', 'daily'], key: 'DAYS' },
  { values: ['much_better', 'slightly_better', 'same', 'slightly_worse', 'much_worse'], key: 'COMPARISON' },
]

const scaleOf = (values: string[]) => SCALES.find(scale => scale.values.join(',') === values.join(','))

/** RF-01: the examples of the question (HU033) first, then the base dictionary. */
export function mapFrequency(text: string, locale: Locale, examples: HintExample[] = [], values = SCALES[0]!.values): Mapped<string> | null {
  const said = plain(text)
  const matches = new Set(examples.filter(example => said.includes(plain(example.text))).map(example => example.value))
  if (matches.size === 1) return { value: [...matches][0]!, confidence: 0.95 }

  const scale = scaleOf(values)
  if (!scale) return null
  for (const dictionary of inOrder(locale)) {
    const value = oneOf(text, dictionary[scale.key])
    if (value) return { value, confidence: 0.85 }
  }
  return null
}

export function mapAgreement(text: string, locale: Locale): Mapped<number> | null {
  for (const dictionary of inOrder(locale)) {
    const value = oneOf(text, dictionary.AGREEMENT)
    if (value) return { value: Number(value), confidence: 0.85 }
  }
  return null
}

/**
 * RF-07: what the phrases defined in the question say; undefined when none of them appears.
 * A phrase inside a longer one does not count ("me operaron" in "no me operaron").
 */
function ownPhrase(text: string, examples: HintExample[]): boolean | null | undefined {
  let rest = plain(text)
  const found = new Set<string>()
  for (const example of [...examples].sort((a, b) => b.text.length - a.text.length)) {
    const next = rest.replace(wordsOf(plain(example.text)), '|')
    if (next !== rest) found.add(example.value)
    rest = next
  }
  if (!found.size) return undefined
  const [value] = found
  return found.size > 1 || value === 'unclear' ? null : value === 'yes'
}

/** RF-03: true or false only for a clear answer; null means "ask again". */
export function mapYesNo(text: string, locale: Locale, examples: HintExample[] = []): boolean | null {
  const own = ownPhrase(text, examples)
  if (own !== undefined) return own

  const dictionary = dictionaries[locale]
  const all = [dictionary, locale === 'en' ? es : en]
  const said = plain(text)
  if (all.some(list => [...list.UNCLEAR, ...list.DOUBT].some(phrase => wordsOf(phrase).test(said)))) return null

  const told = statement(said, all)
  if (told !== null) return told

  const [first = '', ...rest] = said.split(/[,.;!]/).map(part => part.trim()).filter(Boolean)
  const yes = all.flatMap(list => list.YES)
  const no = all.flatMap(list => list.NO)

  // "si duermo mal" is a condition, not a yes: only the accented "sí" may open a sentence.
  if (yes.includes(first) || /^sí (lo )?(he|tengo|soy|estoy|me)(?!\p{L})/u.test(text.trim().toLowerCase())) {
    return rest.some(part => no.includes(part)) ? null : true
  }
  if (no.includes(first) || /^(no (lo )?(he|tengo|soy|estoy|me han)\b|(i )?(haven't|don't have|have not)\b)/.test(first)) {
    return rest.some(part => yes.includes(part)) ? null : false
  }
  return null
}

/** "Me lo diagnosticaron el año pasado" is a yes; denied from the start, a no. */
function statement(said: string, lists: Array<typeof es | typeof en>): boolean | null {
  const sentence = said.replace(/[,.;!]/g, ' ').replace(/\s+/g, ' ').trim()
  const negated = lists.flatMap(list => list.NEGATIONS).some(word => wordsOf(word).test(sentence))

  for (const list of lists) {
    if (!negated && new RegExp(`^${list.LEAD}${list.STATEMENT}`).test(sentence)) return true
    const denied = list.STATEMENT.replace('i (?:was|have been|got) diagnosed', '(?:been )?diagnosed')
    if (new RegExp(`^(?:no )?${list.DENIAL} ${denied}`).test(sentence) && !/(?<![a-z])(pero|but|si|yes)(?![a-z])/.test(sentence)) return false
  }
  return null
}

/** RF-04: the options mentioned, and what matches none of them. A denied mention is ignored. */
export function mapOptions(text: string, options: QuestionOption[], locale: Locale): { values: string[], other?: string } {
  const lists = inOrder(locale)
  const negations = lists.flatMap(list => list.NEGATIONS)
  const fillers = new Set(lists.flatMap(list => list.FILLERS))

  const terms = options.map(option => ({
    value: option.value,
    words: [
      ...[option.label.es, option.label.en ?? ''].flatMap(label => plain(label).split('/')),
      plain(option.value.replace(/_/g, ' ')),
      ...lists.flatMap(list => list.OPTION_WORDS[option.value] ?? []),
    ].filter(word => word.length > 2),
  }))

  const values: string[] = []
  const unknown: string[] = []
  for (const part of plain(text).split(/[,;.]| y | and | e | pero | but /)) {
    const segment = part.replace(/^(y|and|pero|but) /, '').trim()
    if (!segment || negations.some(word => wordsOf(word).test(segment))) continue

    const found = terms.filter(term => term.words.some(word => wordsOf(word).test(segment))).map(term => term.value)
    if (found.length) values.push(...found)
    else {
      const rest = segment.split(' ').filter(word => !fillers.has(word)).join(' ')
      if (rest) unknown.push(rest)
    }
  }

  return { values: [...new Set(values)], ...(unknown.length ? { other: unknown.join(', ') } : {}) }
}

/** RF-05: decimals, words, halves and ranges. A range is its middle point, less sure. */
export function extractNumber(text: string, locale: Locale): Mapped<number> | null {
  const numbers: Record<string, number> = Object.assign({}, ...inOrder(locale).map(list => list.NUMBERS).reverse())
  let said = plain(text).replace(/(\d),(\d)/g, '$1.$2')

  if (/\b(media hora|half an hour)\b/.test(said)) return { value: 0.5, confidence: 1 }
  said = said.replace(/(?<![\p{L}\d])[\p{L}]+(?![\p{L}\d])/gu, word => (word in numbers ? String(numbers[word]) : word))
  said = said.replace(/\b([2-9]0) (?:y )?([1-9])\b/g, (_, tens, unit) => String(Number(tens) + Number(unit)))
  said = said.replace(/\b(un|una|an|a) (?=(hora|vez|dia|ano|hour|day|time|year)\b)/g, '1 ')
  said = said.replace(/(\d+)( horas?| hours?)? (y medi[ao]|and a half)\b/g, (_, number) => String(Number(number) + 0.5))

  const all = said.match(/\d+(\.\d+)?/g) ?? []
  if (all.length === 1) return { value: Number(all[0]), confidence: 1 }

  const range = /(\d+(?:\.\d+)?)(?: horas?| hours?)? ?(?:y|a|o|-|and|to|or) ?(\d+(?:\.\d+)?)/.exec(said)
  return all.length === 2 && range ? { value: (Number(range[1]) + Number(range[2])) / 2, confidence: 0.8 } : null
}

/** What reading an answer needs from its question. */
export interface MappableQuestion {
  type: QuestionType
  options: QuestionOption[]
  examples: HintExample[]
}

export type Reading =
  | { kind: 'value', value: AnswerValue, confidence: number, other?: string }
  /** No clear yes or no, or something that is not among the options. */
  | { kind: 'clarify' }
  /** A scale without a number: "si 1 es nada y 10 es muchísimo…". */
  | { kind: 'anchor' }
  | { kind: 'unknown' }

const OTHER = ['otro', 'other']

export function interpret(question: MappableQuestion, text: string, locale: Locale): Reading {
  const value = (mapped: Mapped<AnswerValue> | null, otherwise: Reading = { kind: 'unknown' }): Reading => (mapped ? { kind: 'value', ...mapped } : otherwise)

  switch (question.type) {
    case 'true_false': {
      const answer = mapYesNo(text, locale, question.examples)
      return answer === null ? { kind: 'clarify' } : { kind: 'value', value: answer, confidence: 1 }
    }
    case 'numeric_free':
      return value(extractNumber(text, locale))
    case 'numeric_scale':
      return value(extractNumber(text, locale), { kind: 'anchor' })
    case 'agreement':
      return value(mapAgreement(text, locale) ?? extractNumber(text, locale), { kind: 'anchor' })
    case 'single_choice':
    case 'multiple_choice': {
      const values = question.options.map(option => option.value)
      if (scaleOf(values)) return value(mapFrequency(text, locale, question.examples, values))

      const found = mapOptions(text, question.options, locale)
      const otherOption = values.find(item => OTHER.includes(item))
      const chosen = found.other && otherOption ? [...new Set([...found.values, otherOption])] : found.values
      const other = found.other && otherOption ? { other: found.other } : {}

      if (question.type === 'multiple_choice') {
        if (chosen.length) return { kind: 'value', value: chosen, confidence: 0.85, ...other }
      }
      else if (chosen.length === 1) return { kind: 'value', value: chosen[0]!, confidence: 0.85, ...other }
      return found.other && !otherOption ? { kind: 'clarify' } : { kind: 'unknown' }
    }
    default:
      return { kind: 'unknown' }
  }
}
