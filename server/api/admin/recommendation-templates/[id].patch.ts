import { requireRole } from '../../../utils/requireRole'
import { uuidParam } from '../../../utils/testStructure'
import { readTemplate, TEMPLATE_COLUMNS, templateDbError, templatesClient } from '../../../utils/templates'

/** HU010: replaces a template (401/403); 404; 422 `invalid_template`; 409 `approved_exists`. */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const id = uuidParam(event, 'id')
  const row = await readTemplate(event)
  const { data, error } = await (await templatesClient(event)).from('recommendation_templates')
    .update(row).eq('id', id).select(TEMPLATE_COLUMNS).maybeSingle()
  if (error) templateDbError(error)
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Plantilla no encontrada' })
  return data
})
