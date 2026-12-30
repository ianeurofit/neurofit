import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { templateDbError, templatesClient } from '../../../utils/templates'

/** HU010: deletes a template (401/403); 404. */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const { data, error } = await (await templatesClient(event)).from('recommendation_templates')
    .delete().eq('id', uuidParam(event, 'id')).select('id').maybeSingle()
  if (error) templateDbError(error)
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Plantilla no encontrada' })
  return data
})
