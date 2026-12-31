import { requireRole } from '../../../../utils/requireRole'
import { uuidParam } from '../../../../utils/testStructure'
import { sendMessage } from '../../../../utils/conversation'
import { conversationDeps } from '../../../../utils/conversationDeps'
import { AnswerError } from '../../../../utils/answers'

/**
 * HU015: one message of the patient and the reply of the assistant. Body `{ message, locale }`.
 * The owner or the assigned evaluator (401/403); 404 when not visible; 409 when closed or
 * abandoned; 422 `invalid_message`; 503 `assistant_unavailable`. The reply arrives whole, so it
 * can be checked for diagnoses before anyone reads it (CA-06).
 */
export default defineEventHandler(async (event) => {
  const { userId, role } = await requireRole(event, ['user', 'evaluator'])
  const assessmentId = uuidParam(event, 'id')
  const body = await readBody(event).catch(() => null)

  try {
    return await sendMessage(conversationDeps(event), { assessmentId, userId, role: role === 'evaluator' ? 'evaluator' : 'user', body })
  }
  catch (error) {
    if (error instanceof AnswerError) throw createError({ statusCode: error.statusCode, statusMessage: error.message, data: error.data })
    throw error
  }
})
