import type { AlertLevel } from '../types/assessment'
import type { Factor, FactorCode, FactorLevel } from './factors'
import { assertNoDiagnosis } from './safety'

// HU023: the plan comes only from approved templates, one goal per modifiable factor at
// 30, 60 and 90 days. A rewrite (LLM, not connected yet) may only change the tone.

export type Horizon = 30 | 60 | 90
export type PlanLocale = 'es' | 'en'
export type Referral = 'none' | 'follow_up' | 'recommended' | 'priority'

export const HORIZONS: Horizon[] = [30, 60, 90]
export const REMINDER_DAYS = [30, 60, 90, 180]

export interface PlanText { goal: string, action: string }

export interface Template {
  factor: FactorCode
  horizonDays: Horizon
  body: Record<PlanLocale, PlanText>
  status: 'draft' | 'approved'
}

export interface PlanGoal {
  /** `<factor>-<horizon>`. */
  id: string
  factor: FactorCode
  level: FactorLevel
  horizonDays: Horizon
  text: Record<PlanLocale, PlanText>
}

export interface RecommendationPlan {
  referral: Referral
  goals: PlanGoal[]
  /** Set when an evaluator adjusted it (CA-05). */
  editedBy?: string
  editedAt?: string
}

export type Rewrites = Record<string, Partial<Record<PlanLocale, string>>>

const REFERRAL: Record<AlertLevel, Referral> = { green: 'none', yellow: 'follow_up', orange: 'recommended', red: 'priority' }

export const referralFor = (level: AlertLevel): Referral => REFERRAL[level]

export function selectTemplates(factors: Factor[], templates: Template[]): Template[] {
  const detected = new Set(factors.map(factor => factor.code))
  return templates.filter(template => template.status === 'approved' && detected.has(template.factor))
}

function toned(original: PlanText, rewrite: string | undefined): PlanText {
  const kept = rewrite?.toLowerCase().includes(original.goal.toLowerCase()) && assertNoDiagnosis(rewrite).safe
  return kept ? { goal: original.goal, action: rewrite! } : { ...original }
}

export function buildPlan(factors: Factor[], templates: Template[], level: AlertLevel, rewrites: Rewrites = {}): RecommendationPlan {
  const approved = selectTemplates(factors, templates)

  return {
    referral: referralFor(level),
    goals: factors.flatMap(factor => HORIZONS.flatMap((horizonDays) => {
      const template = approved.find(item => item.factor === factor.code && item.horizonDays === horizonDays)
      if (!template) return []
      const id = `${factor.code}-${horizonDays}`
      return [{
        id,
        factor: factor.code,
        level: factor.level,
        horizonDays,
        text: { es: toned(template.body.es, rewrites[id]?.es), en: toned(template.body.en, rewrites[id]?.en) },
      }]
    })),
  }
}

export function reminderDates(from: Date): Date[] {
  return REMINDER_DAYS.map(days => new Date(from.getTime() + days * 86_400_000))
}
