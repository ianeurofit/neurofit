import type { H3Event } from 'h3'
import { loadAiEnv, loadAiSettings } from './aiDeps'
import type { ConversationDeps, ThreadMessage } from './conversation'
import { createLlmClient } from './llm/client'
import { createToolRepo } from './llm/tools/repo'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database, Json } from '~~/app/types/database.types'
import type { AssessmentStatus } from '#shared/types/assessment'

// HU015: the Supabase side of the conversation. The service role is used only after the
// assessment was read with the caller's session and the caller may write it.

export function conversationDeps(event: H3Event): ConversationDeps {
  const admin = () => serverSupabaseServiceRole<Database>(event)
  const fail = (what: string): never => {
    throw createError({ statusCode: 500, statusMessage: what })
  }

  return {
    async loadAssessment(id) {
      const client = await serverSupabaseClient<Database>(event)
      const { data } = await client.from('assessments').select('status').eq('id', id).maybeSingle()
      return data && { status: data.status as AssessmentStatus }
    },
    async openThread(assessmentId) {
      const { error } = await admin().from('conversations').upsert({ assessment_id: assessmentId }, { onConflict: 'assessment_id', ignoreDuplicates: true })
      if (error) fail('No se pudo abrir la conversación')
      const { data, error: readError } = await admin().from('conversations').select('id, state').eq('assessment_id', assessmentId).single()
      if (readError) fail('No se pudo abrir la conversación')
      return { id: data!.id, state: data!.state, messages: await threadMessages(event, data!.id) }
    },
    async addMessage(conversationId, role, content) {
      const { data, error } = await admin().from('messages').insert({ conversation_id: conversationId, role, content }).select('id').single()
      if (error) fail('No se pudo guardar el mensaje')
      return data!.id
    },
    async saveState(conversationId, state) {
      const { error } = await admin().from('conversations').update({ state: state as NonNullable<Json> }).eq('id', conversationId)
      if (error) fail('No se pudo guardar la conversación')
    },
    async startConversation(assessmentId) {
      const { data } = await admin().from('assessments').select('mode').eq('id', assessmentId).single()
      if (data?.mode !== 'form') return
      const { count } = await admin().from('answers').select('id', { count: 'exact', head: true }).eq('assessment_id', assessmentId)
      const { error } = await admin().from('assessments').update({ mode: count ? 'mixed' : 'conversation' }).eq('id', assessmentId)
      if (error) fail('No se pudo cambiar de modo')
    },
    repo: assessmentId => createToolRepo(event, assessmentId),
    client: async () => createLlmClient(await loadAiSettings(event), await loadAiEnv(event)),
  }
}

export async function threadMessages(event: H3Event, conversationId: string): Promise<ThreadMessage[]> {
  const { data, error } = await serverSupabaseServiceRole<Database>(event).from('messages')
    .select('role, content').eq('conversation_id', conversationId).in('role', ['user', 'assistant'])
    .order('created_at', { ascending: true }).limit(500)
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer los mensajes' })
  return data as ThreadMessage[]
}
