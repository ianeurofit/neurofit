import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { loadAssessmentView } from '../../../utils/assessments'
import { generateResult } from '../../../utils/results'
import { resultDeps } from '../../../utils/resultDeps'
import { currentScoringModel } from '../../../utils/scoring'
import { completeAssessment } from '#shared/utils/assessment'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'

/**
 * HU011 RF-08: finishes the assessment. With every visible required question resolved it
 * becomes `completed` (the database sets `completed_at` and refuses later writes); answers of
 * questions now hidden become `not_applicable`. The owner or the assigned evaluator (401/403);
 * 404 when not visible; 409 `assessment_closed`; 422 `pending_questions` with `pending`.
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['user', 'evaluator'])
  const id = uuidParam(event, 'id')
  const client = await serverSupabaseClient<Database>(event)

  const view = await loadAssessmentView({ user: client, admin: serverSupabaseServiceRole<Database>(event) }, id).catch(() => {
    throw createError({ statusCode: 500, statusMessage: 'No se pudo leer la evaluación' })
  })
  if (!view) throw createError({ statusCode: 404, statusMessage: 'Evaluación no encontrada', data: { code: 'assessment_not_found' } })

  const result = completeAssessment(view.assessment, view.questions, view.answers)
  if (!result.ok) {
    throw createError({
      statusCode: result.code === 'pending_questions' ? 422 : 409,
      statusMessage: result.code,
      data: { code: result.code, pending: result.pending },
    })
  }

  if (result.notApplicable.length) {
    const ids = view.questions.filter(question => result.notApplicable.includes(question.code)).map(question => question.id)
    const { error } = await client.from('answers').update({ state: 'not_applicable' }).eq('assessment_id', id).in('question_id', ids)
    if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo cerrar la evaluación' })
  }

  const { data, error } = await client.from('assessments').update({ status: result.update.status })
    .eq('id', id).select('id, status, completed_at').single()
  if (error) throw createError({ statusCode: error.code === '42501' ? 403 : 500, statusMessage: 'No se pudo cerrar la evaluación' })

  // HU020: the results are computed on completion. A failure does not undo it: the results
  // page asks for them again.
  await generateResult(await resultDeps(event), id, await currentScoringModel(event)).catch((failure: unknown) => {
    console.error('results_generation_failed', id, failure instanceof Error ? failure.message : failure)
  })

  return { id: data.id, status: data.status, completedAt: data.completed_at }
})
