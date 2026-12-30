import { requireRole } from '../../../../utils/requireRole'
import { uuidParam } from '../../../../utils/testStructure'
import { AnswerError } from '../../../../utils/answers'
import { saveAnswer } from '../../../../utils/saveAnswer'
import type { SaveQuestion } from '../../../../utils/saveAnswer'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { AssessmentStatus, QuestionType } from '#shared/types/assessment'

/**
 * HU013 RF-05 / RF-06: saves one answer (upsert by assessment and question).
 * Body `{ value }` or `{ declined: true }`. The patient who owns the assessment or the assigned
 * evaluator (401/403); 404 `assessment_not_found` when the caller cannot see it (RLS);
 * 409 `assessment_closed`; 422 with the code of `validateAnswer`, `question_not_in_version` or
 * `decline_not_allowed`. The answer is written with the caller's session, so RLS decides last.
 */
export default defineEventHandler(async (event) => {
  const { userId, role } = await requireRole(event, ['user', 'evaluator'])
  const assessmentId = uuidParam(event, 'id')
  const questionCode = getRouterParam(event, 'questionCode') ?? ''
  if (!/^[A-Z0-9_]{1,60}$/.test(questionCode)) throw createError({ statusCode: 422, statusMessage: 'question_not_in_version', data: { code: 'question_not_in_version' } })

  const client = await serverSupabaseClient<Database>(event)
  // The scores and options of a question are not readable by a patient (questions_public):
  // the server reads them with the service role, after RLS let the caller see the assessment.
  const admin = serverSupabaseServiceRole<Database>(event)
  const body = await readBody(event).catch(() => null)

  try {
    return await saveAnswer({
      async loadAssessment(id) {
        const { data, error } = await client.from('assessments').select('id, status, test_id, test_version').eq('id', id).maybeSingle()
        if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo leer la evaluación' })
        return data && { ...data, status: data.status as AssessmentStatus }
      },
      async loadQuestion(testId, code) {
        const { data, error } = await admin.from('questions')
          .select('id, code, test_id, type, config, required, allows_decline, active, options:question_options(value, score, is_exclusive)')
          .eq('test_id', testId).eq('code', code).maybeSingle()
        if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo leer la pregunta' })
        if (!data) return null
        return {
          ...data,
          type: data.type as QuestionType,
          config: (data.config ?? {}) as Record<string, unknown>,
          options: data.options.map(option => ({ value: option.value, score: option.score === null ? null : Number(option.score), isExclusive: option.is_exclusive })),
        } satisfies SaveQuestion
      },
      async upsert(row) {
        const { data, error } = await client.from('answers').upsert(row, { onConflict: 'assessment_id,question_id' }).select('answered_at').single()
        if (error?.code === '42501') throw new AnswerError(403, 'forbidden')
        if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo guardar la respuesta' })
        return data
      },
    }, { assessmentId, questionCode, body, userId, role: role === 'evaluator' ? 'evaluator' : 'user' })
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
