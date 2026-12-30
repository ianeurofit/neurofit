import type { H3Event } from 'h3'
import type { Database, Json } from '../../app/types/database.types'
import { validateTemplate } from '../../shared/utils/scoringConfig'
import type { TemplateInput } from '../../shared/utils/scoringConfig'
import { serverSupabaseClient } from '#supabase/server'

// HU010 CA-05: the plan templates, with the superuser's own session (RLS and audit).

export const TEMPLATE_COLUMNS = 'id, factor, horizon_days, body, status'

export const templatesClient = (event: H3Event) => serverSupabaseClient<Database>(event)

/** The row to write, or 422 `invalid_template` with every problem. */
export async function readTemplate(event: H3Event) {
  const input = (await readBody<TemplateInput | null>(event)) ?? {}
  const { valid, errors } = validateTemplate(input)
  if (!valid) throw createError({ statusCode: 422, statusMessage: 'Plantilla no válida', data: { code: 'invalid_template', errors } })

  return { factor: input.factor as string, horizon_days: input.horizonDays as number, body: input.body as NonNullable<Json>, status: input.status as string }
}

export function templateDbError(error: { code?: string }): never {
  if (error.code === '23505') {
    throw createError({ statusCode: 409, statusMessage: 'Ya hay una plantilla aprobada', data: { code: 'approved_exists' } })
  }
  throw createError({ statusCode: 500, statusMessage: 'No se pudo guardar la plantilla' })
}
