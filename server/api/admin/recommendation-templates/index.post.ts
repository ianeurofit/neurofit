import { requireRole } from '../../../utils/requireRole'
import { readTemplate, TEMPLATE_COLUMNS, templateDbError, templatesClient } from '../../../utils/templates'

/** HU010: adds a template (401/403); 422 `invalid_template`; 409 `approved_exists`. */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const row = await readTemplate(event)
  const { data, error } = await (await templatesClient(event)).from('recommendation_templates')
    .insert(row).select(TEMPLATE_COLUMNS).single()
  if (error) templateDbError(error)
  setResponseStatus(event, 201)
  return data
})
