import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { latestResult, listReminders } from '../../../utils/resultDeps'

/**
 * HU023: the plan of the latest result and its reminders (only the patient sees them, by RLS).
 * The owner, the assigned evaluator or a superuser (401/403); 404 `results_not_found`.
 */
export default defineEventHandler(async (event) => {
  const { role } = await requireRole(event, ['user', 'evaluator', 'superuser'])
  const id = uuidParam(event, 'id')
  const row = await latestResult(event, id)
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Resultados no encontrados', data: { code: 'results_not_found' } })

  return {
    plan: row.recommendation_plan,
    audience: role === 'user' ? 'patient' as const : 'evaluator' as const,
    canEdit: role === 'evaluator',
    reminders: await listReminders(event, id),
  }
})
