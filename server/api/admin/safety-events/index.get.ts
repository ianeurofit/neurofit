import { requireRole } from '../../../utils/requireRole'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'
import type { CrisisReason, SafetyAlert } from '#shared/utils/safety'

/**
 * HU019 CA-02: the safety alerts, the pending ones first. The assigned evaluator or a superuser
 * (401/403); RLS limits the rows, and only then are the names of the patients read.
 */
export default defineEventHandler(async (event): Promise<{ events: SafetyAlert[] }> => {
  await requireRole(event, ['evaluator', 'superuser'])
  const user = await serverSupabaseClient<Database>(event)
  const fail = (): never => {
    throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer las alertas de seguridad' })
  }

  const { data, error } = await user.from('safety_events')
    .select('id, assessment_id, reason, created_at, reviewed_at, assessment:assessments(patient_id)')
    .order('reviewed_at', { ascending: false, nullsFirst: true }).order('created_at', { ascending: false }).limit(100)
  if (error) fail()

  const patientIds = [...new Set(data!.flatMap(row => row.assessment.patient_id ?? []))]
  const profiles = patientIds.length
    ? await serverSupabaseServiceRole<Database>(event).from('profiles').select('id, full_name').in('id', patientIds)
    : { data: [], error: null }
  if (profiles.error) fail()
  const names = new Map(profiles.data!.map(profile => [profile.id, profile.full_name]))

  return {
    events: data!.map(row => ({
      id: row.id,
      assessmentId: row.assessment_id,
      patientName: names.get(row.assessment.patient_id ?? '') ?? null,
      reason: row.reason as CrisisReason,
      createdAt: row.created_at,
      reviewedAt: row.reviewed_at,
    })),
  }
})
