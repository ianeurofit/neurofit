import { requireRole } from '../../utils/requireRole'
import type { EvaluatorAlert } from '#shared/utils/alerts'

/**
 * HU036 CA-03: the active alerts of the evaluator's patients, highest level first.
 *
 * The alerts are stored by the results generation in assessment_results.findings.alerts
 * (HU020), which does not exist yet: until then no assessment has alerts and the list is empty.
 * The rules themselves (alert_rules) are never sent to the client.
 */
export default defineEventHandler(async (event): Promise<{ alerts: EvaluatorAlert[] }> => {
  await requireRole(event, ['evaluator', 'superuser'])
  return { alerts: [] }
})
