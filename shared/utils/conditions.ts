import type { Answer, AnswerValue, Condition, ConditionOperator, QuestionOption, QuestionType } from '../types/assessment'

// HU006: "show this question only if <CODE> <op> <value>". One condition per question; the
// referenced question must exist in the same test and the value must fit its type.

export const CONDITION_OPERATORS: readonly ConditionOperator[] = ['eq', 'neq', 'in', 'any_eq']

/** The operators each type accepts. Free text cannot be the source of a condition. */
export const OPERATORS_BY_TYPE: Record<QuestionType, readonly ConditionOperator[]> = {
  single_choice: ['eq', 'neq', 'in'],
  multiple_choice: ['any_eq'],
  true_false: ['eq', 'neq'],
  numeric_scale: ['eq', 'neq', 'in'],
  agreement: ['eq', 'neq', 'in'],
  numeric_free: ['eq', 'neq'],
  open_text: [],
}

export type ConditionErrorCode = 'unknown_question' | 'invalid_operator' | 'invalid_value' | 'self_reference' | 'cycle'

export type ConditionResult = { ok: true } | { ok: false, code: ConditionErrorCode }

/** What a condition needs to know about the question it points to. */
export interface ConditionTarget {
  code: string
  type: QuestionType
  config: Record<string, unknown>
  options: QuestionOption[]
  dependsOn: Condition | null
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function inRange(value: number, min: unknown, max: unknown) {
  return (!isNumber(min) || value >= min) && (!isNumber(max) || value <= max)
}

/** Whether one answer value is possible for the question. */
function validValue(target: ConditionTarget, value: unknown): boolean {
  switch (target.type) {
    case 'single_choice':
    case 'multiple_choice':
      return typeof value === 'string' && target.options.some(option => option.value === value)
    case 'true_false':
      return typeof value === 'boolean'
    case 'numeric_scale':
      return isNumber(value) && Number.isInteger(value) && inRange(value, target.config.min, target.config.max)
    case 'agreement':
      return isNumber(value) && Number.isInteger(value) && value >= 1 && value <= 5
    case 'numeric_free':
      return isNumber(value) && inRange(value, target.config.min, target.config.max)
    default:
      return false
  }
}

/** The questions a condition reads: one, or several with `any_eq` (HU032). */
export function conditionSources(condition: Condition): string[] {
  return condition.questionCodes?.length ? condition.questionCodes : [condition.questionCode]
}

/**
 * RF-05: the code exists in the test, the operator fits its type and so does the value.
 * HU032: over several questions (`questionCodes`) the operator is `any_eq` and the value must
 * fit every one of them.
 */
export function validateCondition(condition: Condition, questions: ConditionTarget[]): ConditionResult {
  const targets = conditionSources(condition).map(code => questions.find(question => question.code === code))

  if (targets.some(target => !target)) return { ok: false, code: 'unknown_question' }

  const several = (condition.questionCodes?.length ?? 0) > 0
  if (several && condition.op !== 'any_eq') return { ok: false, code: 'invalid_operator' }
  if (!several && !OPERATORS_BY_TYPE[targets[0]!.type].includes(condition.op)) return { ok: false, code: 'invalid_operator' }

  const values = condition.op === 'in' ? condition.value : [condition.value]
  if (!Array.isArray(values) || !values.length || !targets.every(target => values.every(value => validValue(target!, value)))) {
    return { ok: false, code: 'invalid_value' }
  }
  return { ok: true }
}

/**
 * RF-06: the first circular dependency, as the codes of the cycle in the order they depend
 * on each other, or null. A condition over several questions (HU032) follows each of them.
 */
export function detectCycle(questions: Array<{ code: string, dependsOn?: Condition | null }>): string[] | null {
  const next = new Map(questions.map(question => [question.code, question.dependsOn ? conditionSources(question.dependsOn) : []]))
  const done = new Set<string>()

  function visit(code: string, path: string[]): string[] | null {
    const start = path.indexOf(code)
    if (start !== -1) return path.slice(start)
    if (done.has(code) || !next.has(code)) return null

    path.push(code)
    for (const dependency of next.get(code)!) {
      const cycle = visit(dependency, path)
      if (cycle) return cycle
    }
    path.pop()
    done.add(code)
    return null
  }

  for (const { code } of questions) {
    const cycle = visit(code, [])
    if (cycle) return cycle
  }
  return null
}

const FIELD: Record<ConditionErrorCode, string> = {
  unknown_question: 'dependsOn.questionCode',
  self_reference: 'dependsOn.questionCode',
  cycle: 'dependsOn.questionCode',
  invalid_operator: 'dependsOn.op',
  invalid_value: 'dependsOn.value',
}

/**
 * The errors of the condition of question `code`, each on its form field. `questions` are the
 * other questions of the test as stored; the question being saved replaces its stored copy
 * when looking for cycles.
 */
export function conditionErrors(code: string, condition: Condition | null, questions: ConditionTarget[]) {
  if (!condition) return []
  const error = (reason: ConditionErrorCode) => [{ field: FIELD[reason], code: reason }]

  if (conditionSources(condition).includes(code)) return error('self_reference')

  const result = validateCondition(condition, questions.filter(question => question.code !== code))
  if (!result.ok) return error(result.code)

  const graph = [
    ...questions.filter(question => question.code !== code),
    { code, dependsOn: condition },
  ]
  return detectCycle(graph)?.includes(code) ? error('cycle') : []
}

// --- HU032: visibility ------------------------------------------------------------------------

/** What visibility needs to know about a question. Inactive questions are never shown. */
export interface VisibilityQuestion {
  code: string
  dependsOn?: Condition | null
  active?: boolean
}

/** Whether one answer value meets the condition. A list (multiple choice) meets it by any item. */
function meets(condition: Condition, value: AnswerValue): boolean {
  const values = Array.isArray(value) ? value : [value]
  switch (condition.op) {
    case 'eq':
    case 'any_eq':
      return values.some(item => item === condition.value)
    case 'neq':
      return values.every(item => item !== condition.value)
    case 'in':
      return Array.isArray(condition.value) && values.some(item => (condition.value as unknown[]).includes(item))
    default:
      return false
  }
}

/**
 * RF-01: whether the condition of the question holds for the answers. Without an answer to read
 * (unanswered or declined) the question stays hidden. `any_eq` over several questions holds when
 * any of them meets it.
 */
export function isVisible(question: VisibilityQuestion, answers: Map<string, Answer>): boolean {
  const condition = question.dependsOn
  if (!condition) return true

  const given = conditionSources(condition)
    .map(code => answers.get(code))
    .filter((answer): answer is Answer & { value: AnswerValue } => answer?.state === 'answered' && answer.value !== null)

  if (!given.length) return false
  return condition.op === 'any_eq' ? given.some(answer => meets(condition, answer.value)) : meets(condition, given[0]!.value)
}

/**
 * RF-02: the questions shown, in order. It works in cascade: the answer of a hidden question
 * does not count, so whatever depends on it is hidden too.
 */
export function visibleQuestions<Q extends VisibilityQuestion>(questions: Q[], answers: Answer[]): Q[] {
  const byCode = new Map(questions.map(question => [question.code, question]))
  const given = new Map(answers.map(answer => [answer.questionCode, answer]))
  const shown = new Map<string, boolean>()
  const visiting = new Set<string>()

  function isShown(code: string): boolean {
    const question = byCode.get(code)
    if (!question) return true
    if (shown.has(code)) return shown.get(code)!
    if (visiting.has(code)) return false

    visiting.add(code)
    let result = question.active !== false
    if (result && question.dependsOn) {
      const readable = conditionSources(question.dependsOn).filter(source => isShown(source))
      result = isVisible(question, new Map(readable.flatMap(source => (given.has(source) ? [[source, given.get(source)!] as const] : []))))
    }
    visiting.delete(code)
    shown.set(code, result)
    return result
  }

  return questions.filter(question => isShown(question.code))
}

/**
 * RF-04: after saving, the questions that are now hidden but hold an answer (given or declined):
 * the server marks those answers `not_applicable` so results never use them.
 */
export function reconcileHidden(questions: VisibilityQuestion[], answers: Answer[]): string[] {
  const visible = new Set(visibleQuestions(questions, answers).map(question => question.code))
  const known = new Set(questions.map(question => question.code))

  return answers
    .filter(answer => known.has(answer.questionCode) && !visible.has(answer.questionCode))
    .filter(answer => answer.state === 'answered' || answer.state === 'declined')
    .map(answer => answer.questionCode)
}
