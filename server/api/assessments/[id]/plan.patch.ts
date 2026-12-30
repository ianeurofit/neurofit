import { AnswerError } from '../../../utils/answers'
import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { editPlan } from '../../../utils/plan'
import { planEditDeps } from '../../../utils/resultDeps'

/**
 * HU023 CA-05: the assigned evaluator adjusts the plan (401/403); 404 `plan_not_found`;
 * 422 `invalid_plan_change` or `diagnosis_not_allowed`. The previous version is kept.
 */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['evaluator'])
  const id = uuidParam(event, 'id')
  const body = await readBody(event)
  try {
    return await editPlan(await planEditDeps(event), id, body, userId)
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
