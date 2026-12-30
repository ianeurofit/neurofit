import type { H3Event } from 'h3'
import type { Database, Json } from '../../app/types/database.types'
import modelDocument from '../../docs/modelo-test-1.json'
import { parseScoringModel } from '../../shared/utils/scoringModel'
import type { ScoringModel } from '../../shared/utils/scoringModel'
import { TEST_1_CODE } from '../../shared/utils/test1'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

// HU010: the model in force is the last published version; until there is one, the document
// of the repository. The draft gathers the changes not yet published.

export const scoringFail = () => {
  throw createError({ statusCode: 500, statusMessage: 'No se pudo leer el modelo de puntuación' })
}

async function publishedDocument(event: H3Event): Promise<unknown> {
  const { data, error } = await serverSupabaseServiceRole<Database>(event).from('scoring_models').select('document')
    .eq('test_code', TEST_1_CODE).eq('status', 'published').order('published_at', { ascending: false }).limit(1).maybeSingle()
  if (error) scoringFail()
  return data?.document ?? modelDocument
}

export async function currentScoringModel(event: H3Event): Promise<ScoringModel> {
  return parseScoringModel(await publishedDocument(event))
}

/** With the superuser's session, so RLS applies and the audit log names them. */
export async function scoringDraft(event: H3Event) {
  const client = await serverSupabaseClient<Database>(event)
  const { data, error } = await client.from('scoring_models').select('id, document')
    .eq('test_code', TEST_1_CODE).eq('status', 'draft').maybeSingle()
  if (error) scoringFail()
  const current = await publishedDocument(event)

  return {
    client,
    draftId: data?.id ?? null,
    document: (data?.document ?? current) as unknown,
    current: parseScoringModel(current),
    async save(document: object) {
      const value = document as unknown as NonNullable<Json>
      const { error } = data
        ? await client.from('scoring_models').update({ document: value }).eq('id', data.id)
        : await client.from('scoring_models').insert({ test_code: TEST_1_CODE, document: value })
      if (error) scoringFail()
    },
  }
}
