import { requireRole } from '../../../../utils/requireRole'
import { uuidParam } from '../../../../utils/testStructure'
import { progressOf } from '../../../../utils/conversation'
import { threadMessages } from '../../../../utils/conversationDeps'
import { loadAiEnv, loadAiSettings } from '../../../../utils/aiDeps'
import { createLlmClient } from '../../../../utils/llm/client'
import { restoreState } from '../../../../utils/llm/conversationState'
import { createToolRepo } from '../../../../utils/llm/tools/repo'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { CrisisReason } from '#shared/utils/safety'

/**
 * HU015: the conversation so far, to resume it. The owner or the assigned evaluator (401/403);
 * 404 when not visible. `crisis`: the help lines stay on screen once a risk was seen (HU019).
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['user', 'evaluator'])
  const id = uuidParam(event, 'id')
  const client = await serverSupabaseClient<Database>(event)
  const { data: assessment } = await client.from('assessments').select('status').eq('id', id).maybeSingle()
  if (!assessment) throw createError({ statusCode: 404, statusMessage: 'Evaluación no encontrada', data: { code: 'assessment_not_found' } })

  // Read with the service role once the assessment is known to be visible: the patient does not
  // see the alerts, only that the lines have to stay.
  const admin = serverSupabaseServiceRole<Database>(event)
  const { data: conversation } = await admin.from('conversations').select('id, state').eq('assessment_id', id).maybeSingle()
  const { data: alerts, error } = await admin.from('safety_events').select('reason').eq('assessment_id', id)
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudo leer la conversación' })

  const reasons = alerts.map(alert => alert.reason as CrisisReason)
  const available = await Promise.all([loadAiSettings(event), loadAiEnv(event)])
    .then(([settings, env]) => Boolean(createLlmClient(settings, env)))
    .catch(() => false)

  return {
    messages: conversation ? await threadMessages(event, conversation.id) : [],
    crisis: (['acute_neuro', 'self_harm', 'other'] as const).find(reason => reasons.includes(reason)) ?? null,
    awaitingConfirmation: restoreState(conversation?.state).awaitingConfirmation === true,
    percent: await progressOf(createToolRepo(event, id)),
    status: assessment.status,
    available,
  }
})
