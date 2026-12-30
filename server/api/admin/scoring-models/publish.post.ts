import { requireRole } from '../../../utils/requireRole'
import { scoringDraft, scoringFail } from '../../../utils/scoring'
import { bumpVersion } from '#shared/utils/scoringConfig'
import { parseScoringModel } from '#shared/utils/scoringModel'
import type { Json } from '~~/app/types/database.types'

/** HU010 CA-02: the draft becomes a new version (401/403); 409 `no_changes`; 422 `invalid_model`. */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const body = await readBody<{ kind?: unknown } | null>(event)
  const kind = body?.kind === 'major' ? 'major' : 'minor'

  const draft = await scoringDraft(event)
  if (!draft.draftId) throw createError({ statusCode: 409, statusMessage: 'No hay cambios', data: { code: 'no_changes' } })

  const version = bumpVersion(draft.current.version, kind)
  const document = { ...draft.document as object, model_version: version }
  try {
    parseScoringModel(document)
  }
  catch {
    throw createError({ statusCode: 422, statusMessage: 'El modelo no es válido', data: { code: 'invalid_model' } })
  }

  const { error } = await draft.client.from('scoring_models')
    .update({ document: document as unknown as NonNullable<Json>, version, status: 'published', published_at: new Date().toISOString() })
    .eq('id', draft.draftId)
  if (error) scoringFail()

  return { version }
})
