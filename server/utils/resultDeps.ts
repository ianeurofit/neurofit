import type { H3Event } from 'h3'
import type { Database, Json } from '../../app/types/database.types'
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

  return {
    async loadAssessment(id) {
      const { data, error } = await user.from('assessments').select('status, test_id').eq('id', id).maybeSingle()
      if (error) fail()
      if (!data) return null
      const test = await admin.from('tests').select('code').eq('id', data.test_id).single()
      if (test.error) fail()
      testCode = test.data!.code
      return { status: data.status, testId: data.test_id, testCode }
    },
    latest: id => latestResult(event, id),
    async loadInputs(id, testId) {
      const [questions, answers, rules] = await Promise.all([
        admin.from('questions').select('id, code, type, direction, required, depends_on, active, is_draft_content, options:question_options(value, label, score, position)').eq('test_id', testId),
        user.from('answers').select('question_id, value, state, source').eq('assessment_id', id),
        admin.from('alert_rules').select('code, level, expression, message, active').eq('test_code', testCode),
      ])
      if (questions.error || answers.error || rules.error) fail()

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
      }
    },
    async insert(id, result) {
      const { error } = await admin.from('assessment_results').insert({
        assessment_id: id,
        findings: result.findings as unknown as NonNullable<Json>,
        risk_factors: result.risk_factors as unknown as NonNullable<Json>,
        brain_index: result.brain_index as unknown as Json,
        alert_level: result.alert_level,
        completeness: result.completeness,
        model_version: result.model_version,
      })
      if (error) fail()
    },
  }
}
