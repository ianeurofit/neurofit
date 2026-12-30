import type { Factor } from '../../shared/utils/factors'
import type { Template } from '../../shared/utils/plan'

export const sleepFactor: Factor = { code: 'sleep', level: 'medium', evidence: ['SLP_002'] }
export const isolationFactor: Factor = { code: 'isolation', level: 'high', evidence: ['SOC_001'] }

export function template(factor: Template['factor'], horizonDays: Template['horizonDays'], status: Template['status'] = 'approved'): Template {
  const goal = `${factor} ${horizonDays}`
  return { factor, horizonDays, status, body: { es: { goal, action: `Plantilla: ${goal}` }, en: { goal, action: `Template: ${goal}` } } }
}

export const templates: Template[] = (['sleep', 'isolation'] as const)
  .flatMap(factor => ([30, 60, 90] as const).map(horizon => template(factor, horizon)))
