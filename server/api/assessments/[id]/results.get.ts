import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { presentResult } from '../../../utils/results'
import { latestResult } from '../../../utils/resultDeps'

/**
 * HU020: the latest results. The patient who owns the assessment, the assigned evaluator or a
 * superuser (401/403); 404 `results_not_found`. The patient gets no question codes (CA-03).
 */
export default defineEventHandler(async (event) => {
  const { role } = await requireRole(event, ['user', 'evaluator', 'superuser'])
  const row = await latestResult(event, uuidParam(event, 'id'))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Resultados no encontrados', data: { code: 'results_not_found' } })
  return presentResult(row, role === 'user' ? 'patient' : 'evaluator')
})
