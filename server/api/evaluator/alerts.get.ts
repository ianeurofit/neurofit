import { requireRole } from '../../utils/requireRole'
import { listAlerts } from '../../utils/results'
import type { AlertRow } from '../../utils/results'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { EvaluatorAlert } from '#shared/utils/alerts'

/**
 * HU036 CA-03: the active alerts of the evaluator's patients, highest level first. RLS limits
 * the results to assigned patients; only then are their names read. The rules are never sent.
 */
export default defineEventHandler(async (event): Promise<{ alerts: EvaluatorAlert[] }> => {
  await requireRole(event, ['evaluator', 'superuser'])
  const user = await serverSupabaseClient<Database>(event)
  const { data, error } = await user.from('assessment_results')
    .select('assessment_id, generated_at, findings, assessment:assessments(patient_id)')
    .order('generated_at', { ascending: false }).limit(500)
  if (error) throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer las alertas' })

  // HU025: anonymised assessments have nobody to alert about.
  const rows = data.flatMap(row => (row.assessment.patient_id ? [{ ...row, patientId: row.assessment.patient_id }] : []))
  const patientIds = [...new Set(rows.map(row => row.patientId))]
  const profiles = patientIds.length
    ? await serverSupabaseServiceRole<Database>(event).from('profiles').select('id, full_name').in('id', patientIds)
    : { data: [], error: null }
  if (profiles.error) throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer las alertas' })
  const names = new Map(profiles.data.map(profile => [profile.id, profile.full_name]))

  return {
    alerts: listAlerts(rows.map(row => ({
      assessment_id: row.assessment_id,
      generated_at: row.generated_at,
      findings: row.findings as AlertRow['findings'],
      patientName: names.get(row.patientId) ?? null,
    }))),
  }
})
