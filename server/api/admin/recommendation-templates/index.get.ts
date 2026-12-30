import { requireRole } from '../../../utils/requireRole'
import { TEMPLATE_COLUMNS, templateDbError, templatesClient } from '../../../utils/templates'

/** HU010: every template, by factor and horizon (401/403). */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const { data, error } = await (await templatesClient(event)).from('recommendation_templates')
    .select(TEMPLATE_COLUMNS).order('factor').order('horizon_days').order('created_at')
  if (error) templateDbError(error)
  return data
})
