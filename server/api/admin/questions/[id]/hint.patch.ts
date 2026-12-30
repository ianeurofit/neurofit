import { requireRole } from '../../../../utils/requireRole'
import { findQuestion, questionDbError, requireEditableTest, uuidParam } from '../../../../utils/testStructure'
import { parentTestId } from '../../../../utils/questionSave'
import { hintUpdate } from '#shared/utils/hints'
import type { Json } from '~~/app/types/database.types'

/**
 * HU033: saves the conversational hint of a question and its review state.
 * Body `{ conversationalHint: { es, en, examples?, sensitive? }, status?: 'draft' | 'approved' }`.
 * A draft may be incomplete; approving (CA-04) needs a complete hint (422 with every error).
 * Only a superuser (401/403), only on a draft test (404/409).
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const questionId = uuidParam(event, 'id')
  const testId = await parentTestId(event, 'questions', questionId)
  const { client } = await requireEditableTest(event, testId)

  const question = await findQuestion(client, testId, questionId)
  if (!question) throw createError({ statusCode: 404, statusMessage: 'Pregunta no encontrada' })

  const update = hintUpdate(await readBody(event).catch(() => null), question)
  if (!update.ok) throw createError({ statusCode: 422, statusMessage: 'Pista incompleta', data: { errors: update.errors } })

  const { error } = await client.rpc('set_question_hint', {
    question: questionId,
    hint: update.hint as unknown as Json,
    status: update.status,
  })
  if (error) questionDbError(error)

  return await findQuestion(client, testId, questionId)
})
