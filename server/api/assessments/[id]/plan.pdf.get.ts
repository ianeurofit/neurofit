import es from '../../../../i18n/locales/es.json'
import en from '../../../../i18n/locales/en.json'
import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { latestResult } from '../../../utils/resultDeps'
import { planPdf } from '#shared/utils/planPdf'

/**
 * HU023 CA-06: the plan as a PDF (`?lang=en`, Spanish otherwise). Same access as the plan;
 * 404 `plan_not_found`.
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['user', 'evaluator', 'superuser'])
  const row = await latestResult(event, uuidParam(event, 'id'))
  const plan = row?.recommendation_plan
  if (!plan) throw createError({ statusCode: 404, statusMessage: 'Plan no encontrado', data: { code: 'plan_not_found' } })

  const locale = getQuery(event).lang === 'en' ? 'en' : 'es'
  const { results } = locale === 'en' ? en : es
  const names: Record<string, string> = results.factors.names

  setHeader(event, 'content-type', 'application/pdf')
  setHeader(event, 'content-disposition', 'attachment; filename="neurofit-plan.pdf"')
  setHeader(event, 'cache-control', 'private, no-store')
  return Buffer.from(planPdf(plan, locale, {
    title: results.plan.title,
    disclaimer: results.disclaimer,
    referral: results.plan.referral[plan.referral],
    horizon: days => results.plan.horizon.replace('{days}', String(days)),
    factor: code => names[code] ?? code,
  }))
})
