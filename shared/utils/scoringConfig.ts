import type { AlertExpression, AlertLevel, LocalizedText, QuestionDirection, QuestionType } from '../types/assessment'
import type { FactorCode } from './factors'
import { HORIZONS } from './plan'

// HU010: what the superuser may change in the scoring model and the plan templates. The model
// stays one document; a change edits a copy of it. No free formulas.

export interface ValidationResult { valid: boolean, code?: string }
export interface TemplateValidation { valid: boolean, errors: Array<{ field: string, code: string }> }

export interface QuestionRule { expression: AlertExpression, level: AlertLevel, message: LocalizedText }
export interface ScoringChange { weight?: number | null, direction?: QuestionDirection, rule?: QuestionRule | null }

export const FACTOR_CODES: readonly FactorCode[] = ['physical_inactivity', 'sleep', 'nutrition', 'tobacco_alcohol',
  'isolation', 'cardiometabolic', 'emotional_health', 'medication_review']

const invalid = (code: string): ValidationResult => ({ valid: false, code })

export function validateWeight(weight: unknown): ValidationResult {
  if (weight === null) return { valid: true }
  return typeof weight === 'number' && Number.isFinite(weight) && weight >= 0 ? { valid: true } : invalid('invalid_weight')
}

export function validateAlertRule(rule: AlertExpression, question: { type: QuestionType, options: Array<{ value: string }> }): ValidationResult {
  if (!('code' in rule)) return invalid('incompatible_operator')
  if (question.type === 'open_text') return invalid('incompatible_operator')
  const numeric = question.type === 'numeric_scale' || question.type === 'numeric_free'
  if ('gte' in rule) {
    if (!numeric) return invalid('incompatible_operator')
    return Number.isFinite(rule.gte) ? { valid: true } : invalid('incompatible_value')
  }

  const values: unknown[] = 'in' in rule ? rule.in : 'eq' in rule ? [rule.eq] : []
  const fits = (value: unknown) => numeric
    ? Number.isFinite(value)
    : question.type === 'true_false' ? typeof value === 'boolean' : question.options.some(option => option.value === value)
  return Array.isArray(values) && values.length > 0 && values.every(fits) ? { valid: true } : invalid('incompatible_value')
}

export function bumpVersion(current: string, kind: 'major' | 'minor'): string {
  const [, major, minor, , suffix = ''] = current.match(/^(\d+)\.(\d+)\.(\d+)(-.+)?$/) ?? []
  if (major === undefined) throw new Error(`Not a version: ${current}`)
  return `${kind === 'major' ? `${Number(major) + 1}.0` : `${major}.${Number(minor) + 1}`}.0${suffix}`
}

export interface TemplateInput { factor?: unknown, horizonDays?: unknown, body?: unknown, status?: unknown }

export function validateTemplate(template: TemplateInput): TemplateValidation {
  const errors: TemplateValidation['errors'] = []
  const body = (template.body ?? {}) as Partial<Record<'es' | 'en', { goal?: unknown, action?: unknown }>>
  const filled = (value: unknown, max: number) => typeof value === 'string' && value.trim().length > 0 && value.length <= max

  if (!FACTOR_CODES.includes(template.factor as FactorCode)) errors.push({ field: 'factor', code: 'invalid_factor' })
  if (!HORIZONS.includes(template.horizonDays as 30)) errors.push({ field: 'horizonDays', code: 'invalid_horizon' })
  for (const locale of ['es', 'en'] as const) {
    if (!filled(body[locale]?.goal, 200) || !filled(body[locale]?.action, 1000)) errors.push({ field: `body.${locale}`, code: 'missing_text' })
  }
  if (template.status !== 'draft' && template.status !== 'approved') errors.push({ field: 'status', code: 'invalid_status' })

  return { valid: errors.length === 0, errors }
}

type Document = Record<string, unknown>

/** A copy of the model document with one question changed. A rule replaces the model's alert. */
export function applyScoringChange(document: unknown, code: string, change: ScoringChange): Document {
  const next = structuredClone(document) as Record<string, Record<string, unknown> | undefined>

  if (change.weight !== undefined) next.weights = { ...next.weights, [code]: change.weight }
  if (change.direction !== undefined) next.directions = { ...next.directions, [code]: change.direction }
  if (change.rule !== undefined) {
    const { [code]: _rule, ...others } = next.question_rules ?? {}
    next.question_rules = change.rule ? { ...others, [code]: change.rule } : others
    if (change.rule && next.alert_answers) {
      const { [code]: _alert, ...alerts } = next.alert_answers
      next.alert_answers = alerts
    }
  }
  return next
}
