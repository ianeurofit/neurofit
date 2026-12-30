import type { H3Event } from 'h3'
import type { Database, Json } from '../../app/types/database.types'
import type { RecommendationPlan, Template } from '../../shared/utils/plan'
import type { IndexQuestion } from '../../shared/utils/brainIndex'
import { toFormAnswer } from '../../shared/utils/assessment'
import type { AlertRule } from '../../shared/types/assessment'
import type { ResultDeps, StoredResult } from './results'
import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

// HU020: the Supabase side of the results. The caller's session decides what they may see;
// the service role reads the questionnaire and writes the result.

const fail = () => {
  throw createError({ statusCode: 500, statusMessage: 'No se pudieron leer los resultados' })
}

/** The newest stored result, read with the caller's session (RLS), or null. */
export async function latestResult(event: H3Event, id: string): Promise<(StoredResult & { generated_at: string }) | null> {
  const user = await serverSupabaseClient<Database>(event)
  const { data, error } = await user.from('assessment_results').select('*')
    .eq('assessment_id', id).order('generated_at', { ascending: false }).limit(1).maybeSingle()
  if (error) fail()
  return data as unknown as (StoredResult & { generated_at: string }) | null
}

export async function resultDeps(event: H3Event): Promise<ResultDeps> {
  const user = await serverSupabaseClient<Database>(event)
  const admin = serverSupabaseServiceRole<Database>(event)

  // alert_rules belong to a test by its code, not by the version's id.
  let testCode = ''
  let patientId = ''

  return {
    async loadAssessment(id) {
      const { data, error } = await user.from('assessments').select('status, test_id, patient_id').eq('id', id).maybeSingle()
      if (error) fail()
      if (!data?.patient_id) return null
      const test = await admin.from('tests').select('code').eq('id', data.test_id).single()
      if (test.error) fail()
      testCode = test.data!.code
      patientId = data.patient_id
      return { status: data.status, testId: data.test_id, testCode }
    },
    latest: id => latestResult(event, id),
    async loadInputs(id, testId) {
      const [questions, answers, rules, templates] = await Promise.all([
        admin.from('questions').select('id, code, type, direction, required, depends_on, active, is_draft_content, options:question_options(value, label, score, position)').eq('test_id', testId),
        user.from('answers').select('question_id, value, state, source').eq('assessment_id', id),
        admin.from('alert_rules').select('code, level, expression, message, active').eq('test_code', testCode),
        admin.from('recommendation_templates').select('factor, horizon_days, body, status').eq('status', 'approved'),
      ])
      if (questions.error || answers.error || rules.error || templates.error) fail()

      const codeById = new Map(questions.data!.map(row => [row.id, row.code]))
      return {
        questions: questions.data!.map(row => ({
          code: row.code,
          type: row.type,
          direction: row.direction,
          required: row.required,
          dependsOn: row.depends_on,
          active: row.active,
          isDraftContent: row.is_draft_content,
          options: [...row.options].sort((a, b) => a.position - b.position).map(option => ({ value: option.value, label: option.label, score: option.score })),
        })) as unknown as IndexQuestion[],
        answers: answers.data!.flatMap(row => toFormAnswer(row as Parameters<typeof toFormAnswer>[0], codeById) ?? []),
        rules: rules.data as unknown as AlertRule[],
        templates: templates.data!.map(row => ({ factor: row.factor, horizonDays: row.horizon_days, body: row.body, status: row.status })) as unknown as Template[],
      }
    },
    async insert(id, result) {
      const { error } = await admin.from('assessment_results').insert({
        assessment_id: id,
        findings: result.findings as unknown as NonNullable<Json>,
        risk_factors: result.risk_factors as unknown as NonNullable<Json>,
        brain_index: result.brain_index as unknown as Json,
        recommendation_plan: result.recommendation_plan as unknown as Json,
        alert_level: result.alert_level,
        completeness: result.completeness,
        model_version: result.model_version,
      })
      if (error) fail()
    },
    async scheduleReminders(id, dates) {
      const existing = await admin.from('reminders').select('id').eq('assessment_id', id).limit(1)
      if (existing.error) fail()
      if (existing.data!.length) return
      const { error } = await admin.from('reminders')
        .insert(dates.map(date => ({ patient_id: patientId, assessment_id: id, due_at: date.toISOString() })))
      if (error) fail()
    },
  }
}

export interface ReminderView { id: string, dueAt: string, enabled: boolean }

/** HU023: read with the caller's session, so only the patient gets their reminders. */
export async function listReminders(event: H3Event, assessmentId: string): Promise<ReminderView[]> {
  const user = await serverSupabaseClient<Database>(event)
  const { data, error } = await user.from('reminders').select('id, due_at, enabled')
    .eq('assessment_id', assessmentId).order('due_at')
  if (error) fail()
  return data!.map(row => ({ id: row.id, dueAt: row.due_at, enabled: row.enabled }))
}

/** HU023 CA-05: the caller's session decides visibility; the service role adds the version. */
export async function planEditDeps(event: H3Event) {
  const admin = serverSupabaseServiceRole<Database>(event)

  return {
    latest: async (id: string) => {
      const user = await serverSupabaseClient<Database>(event)
      const { data, error } = await user.from('assessment_results').select('*')
        .eq('assessment_id', id).order('generated_at', { ascending: false }).limit(1).maybeSingle()
      if (error) fail()
      return data as (Omit<NonNullable<typeof data>, 'recommendation_plan'> & { recommendation_plan: RecommendationPlan | null }) | null
    },
    insertVersion: async (previous: { assessment_id: string }, plan: RecommendationPlan) => {
      const { id: _id, generated_at: _date, ...row } = previous as Database['public']['Tables']['assessment_results']['Row']
      const { error } = await admin.from('assessment_results').insert({ ...row, recommendation_plan: plan as unknown as Json })
      if (error) fail()
    },
  }
}
