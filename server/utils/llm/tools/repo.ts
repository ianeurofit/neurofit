import type { H3Event } from 'h3'
import { loadAssessmentView } from '../../assessments'
import { generateResult } from '../../results'
import { resultDeps } from '../../resultDeps'
import { currentScoringModel } from '../../scoring'
import { completeAssessment, toFormAnswer } from '../../../../shared/utils/assessment'
import type { AssessmentStatus, Condition, ConversationalHint, LocalizedText, QuestionType } from '../../../../shared/types/assessment'
import type { ToolQuestion, ToolRepo } from './types'
import type { Database, Json } from '~~/app/types/database.types'
import { serverSupabaseServiceRole } from '#supabase/server'

/**
 * HU016 CA-05: the Supabase side of the tools, with the service role. The endpoint (HU015)
 * must have checked that the caller may write this assessment before building it.
 */
export function createToolRepo(event: H3Event, assessmentId: string): ToolRepo {
  const admin = serverSupabaseServiceRole<Database>(event)
  const fail = (what: string) => {
    throw new Error(`tool_repo_${what}`)
  }

  let testId = ''
  let cached: ToolQuestion[] | null = null

  async function assessment() {
    const { data, error } = await admin.from('assessments').select('status, test_id').eq('id', assessmentId).single()
    if (error) fail('assessment')
    testId = data!.test_id
    return { status: data!.status as AssessmentStatus }
  }

  async function questions() {
    if (cached) return cached
    if (!testId) await assessment()
    const { data, error } = await admin.from('questions')
      .select('id, code, type, config, required, allows_decline, depends_on, position, conversational_hint, section:test_sections(position), options:question_options(value, label, score, position, is_exclusive)')
      .eq('test_id', testId).eq('active', true)
    if (error) fail('questions')
    cached = data!
      .sort((a, b) => (a.section?.position ?? 0) - (b.section?.position ?? 0) || a.position - b.position)
      .map(row => ({
        id: row.id,
        code: row.code,
        type: row.type as QuestionType,
        config: (row.config ?? {}) as Record<string, unknown>,
        required: row.required,
        allows_decline: row.allows_decline,
        dependsOn: row.depends_on as Condition | null,
        examples: (row.conversational_hint as ConversationalHint | null)?.examples ?? [],
        hint: row.conversational_hint as ConversationalHint | null,
        options: [...row.options].sort((a, b) => a.position - b.position)
          .map(option => ({ value: option.value, score: option.score === null ? null : Number(option.score), isExclusive: option.is_exclusive, label: option.label as LocalizedText })),
      }))
    return cached
  }

  return {
    assessment,
    questions,
    async answers() {
      const codeById = new Map((await questions()).map(question => [question.id, question.code]))
      const { data, error } = await admin.from('answers').select('question_id, value, state, source, needs_confirmation').eq('assessment_id', assessmentId)
      if (error) fail('answers')
      return data!.flatMap((row) => {
        const answer = toFormAnswer(row, codeById)
        return answer ? { ...answer, needsConfirmation: row.needs_confirmation } : []
      })
    },
    async upsertAnswer(row) {
      const { error } = await admin.from('answers').upsert({ ...row, answered_at: new Date().toISOString() }, { onConflict: 'assessment_id,question_id' })
      if (error) fail('upsert')
    },
    async flagAnswer(questionId) {
      const { error } = await admin.from('answers').update({ needs_confirmation: true }).eq('assessment_id', assessmentId).eq('question_id', questionId)
      if (error) fail('flag')
    },
    async addEvent(row) {
      const { error } = await admin.from('extraction_events').insert({
        assessment_id: row.assessmentId,
        message_id: row.messageId,
        question_id: row.questionId,
        action: row.action,
        payload: row.payload as NonNullable<Json>,
      })
      if (error) fail('event')
    },
    async addSafetyEvent(row) {
      const { error } = await admin.from('safety_events').upsert(
        { assessment_id: row.assessmentId, message_id: row.messageId, reason: row.reason },
        { onConflict: 'message_id,reason', ignoreDuplicates: true },
      )
      if (error) fail('safety_event')
    },
    // As `POST /api/assessments/:id/complete` does.
    async finish() {
      const view = await loadAssessmentView({ user: admin, admin }, assessmentId)
      if (!view) return fail('view')
      const result = completeAssessment(view.assessment, view.questions, view.answers)
      if (!result.ok) return fail(result.code)

      if (result.notApplicable.length) {
        const ids = view.questions.filter(question => result.notApplicable.includes(question.code)).map(question => question.id)
        const { error } = await admin.from('answers').update({ state: 'not_applicable' }).eq('assessment_id', assessmentId).in('question_id', ids)
        if (error) fail('not_applicable')
      }
      const { error } = await admin.from('assessments').update({ status: result.update.status }).eq('id', assessmentId)
      if (error) fail('complete')

      // HU020: a failure does not undo the completion; the results page asks for them again.
      await generateResult(await resultDeps(event), assessmentId, await currentScoringModel(event)).catch((failure: unknown) => {
        console.error('results_generation_failed', assessmentId, failure instanceof Error ? failure.message : failure)
      })
    },
  }
}
