import { AnswerError } from '../../../../utils/answers'
import { requireRole } from '../../../../utils/requireRole'
import { uuidParam } from '../../../../utils/testStructure'
import { recalculateResult } from '../../../../utils/results'
import { resultDeps } from '../../../../utils/resultDeps'
import { currentScoringModel } from '../../../../utils/scoring'

/**
 * HU010 CA-04: a new result with the version in force, keeping the previous one (401/403);
 * 404 `results_not_found`; `created: false` when it already has that version.
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const id = uuidParam(event, 'assessmentId')
  try {
    return await recalculateResult(await resultDeps(event), id, await currentScoringModel(event))
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
