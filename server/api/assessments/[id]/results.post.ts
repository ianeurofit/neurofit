import { AnswerError } from '../../../utils/answers'
import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { generateResult } from '../../../utils/results'
import { resultDeps } from '../../../utils/resultDeps'
import { currentScoringModel } from '../../../utils/scoring'

/**
 * HU020: computes the results of a completed assessment. The owner or the assigned evaluator
 * (401/403); 404 when not visible; 409 `assessment_not_completed`; 422 `no_scoring_model`.
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['user', 'evaluator'])
  const id = uuidParam(event, 'id')
  try {
    return await generateResult(await resultDeps(event), id, await currentScoringModel(event))
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
