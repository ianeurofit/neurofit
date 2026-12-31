import { chunks, readAll } from '../../utils/privacy'
import { requireRole } from '../../utils/requireRole'
import { buildExport } from '#shared/utils/privacy'
import type { Database } from '~~/app/types/database.types'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

/**
 * HU025 CA-01: the patient's own data as a JSON file (401/403). Read with their session, so
 * RLS applies; clinical notes, scoring and evidence codes are not part of it.
 */
export default defineEventHandler(async (event) => {
  const { userId } = await requireRole(event, ['user'])
  const client = await serverSupabaseClient<Database>(event)
  const fail = (): never => {
    throw createError({ statusCode: 500, statusMessage: 'No se pudieron exportar los datos' })
  }

  const [profile, consents, assessments, reminders, voice] = await Promise.all([
    client.from('profiles').select('id, email, full_name, role, created_at').eq('id', userId),
    client.from('consents').select('patient_id, version, accepted_at').eq('patient_id', userId),
    client.from('assessments').select('id, patient_id, mode, status, started_at, completed_at, test:tests(code, title)').eq('patient_id', userId).order('created_at'),
    client.from('reminders').select('patient_id, assessment_id, due_at, enabled').eq('patient_id', userId),
    client.from('voice_consents').select('patient_id, version, accepted_at').eq('patient_id', userId),
  ])
  if (profile.error || consents.error || assessments.error || reminders.error || voice.error) fail()

  const ids = assessments.data!.map(row => row.id)
  const [answers, results, messages] = await Promise.all([
    readAll((from, to) => client.from('answers').select('assessment_id, question_id, value, state, source, evidence, answered_at')
      .in('assessment_id', ids).order('id').range(from, to)),
    readAll((from, to) => client.from('assessment_results').select('assessment_id, generated_at, alert_level, completeness, model_version, brain_index, findings, recommendation_plan')
      .in('assessment_id', ids).order('id').range(from, to)),
    readAll((from, to) => client.from('messages').select('role, content, created_at, conversation:conversations!inner(assessment_id)')
      .in('conversation.assessment_id', ids).neq('role', 'tool').order('created_at').order('id').range(from, to)),
  ])
  if (!answers || !results || !messages) return fail()

  // The questionnaire is only readable with the service role; only the asked codes are sent.
  const admin = serverSupabaseServiceRole<Database>(event)
  const pages = await Promise.all(chunks([...new Set(answers.map(row => row.question_id))])
    .map(part => admin.from('questions').select('id, code, prompt').in('id', part)))
  if (pages.some(page => page.error)) fail()
  const byId = new Map(pages.flatMap(page => page.data ?? []).map(row => [row.id, row]))

  const file = buildExport({
    userId,
    profile: profile.data!,
    // HU046: the acceptance of the voice is told apart from the informed consent.
    consents: [...consents.data!, ...voice.data!.map(row => ({ ...row, kind: 'voice' }))],
    assessments: assessments.data!,
    answers: answers.map(({ question_id, ...row }) => ({ ...row, question: byId.get(question_id)?.code, prompt: byId.get(question_id)?.prompt })),
    results: results.map(({ findings, recommendation_plan: plan, ...row }) => {
      const { areas = [], alerts = [] } = findings as { areas?: Array<Record<string, unknown>>, alerts?: unknown[] }
      const { editedBy: _editor, ...ownPlan } = (plan ?? {}) as Record<string, unknown>
      return { ...row, findings: { areas: areas.map(area => ({ ...area, evidence: [] })), alerts }, recommendation_plan: plan ? ownPlan : null }
    }),
    reminders: reminders.data!,
    messages: messages.map(({ conversation, ...row }) => ({ ...row, assessment_id: conversation.assessment_id })),
  })

  setHeader(event, 'content-disposition', 'attachment; filename="neurofit-mis-datos.json"')
  setHeader(event, 'cache-control', 'private, no-store')
  return file
})
