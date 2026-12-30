import { requireRole } from '../../../utils/requireRole'
import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { ConversationalHint, LocalizedText, QuestionType } from '#shared/types/assessment'

/** HU017: the questions of published tests and drafts, to try phrases before publishing. Superuser only (401/403). */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const client = await serverSupabaseClient<Database>(event)
  const { data, error } = await client.from('questions')
    .select('id, code, prompt, type, conversational_hint, options:question_options(value, label, position), test:tests!inner(code, status, version)')
    .in('test.status', ['published', 'draft']).eq('active', true).neq('type', 'open_text').order('code').limit(2000)
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer las preguntas' })

  return {
    questions: data.map(row => ({
      id: row.id,
      test: row.test.code,
      version: row.test.version,
      draft: row.test.status === 'draft',
      code: row.code,
      prompt: row.prompt as LocalizedText,
      type: row.type as QuestionType,
      options: [...row.options].sort((a, b) => a.position - b.position)
        .map(option => ({ value: option.value, label: option.label as LocalizedText, score: null, isExclusive: false })),
      examples: (row.conversational_hint as ConversationalHint | null)?.examples ?? [],
    })),
  }
})
