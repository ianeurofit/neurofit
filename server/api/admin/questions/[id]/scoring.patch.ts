import { requireRole } from '../../../../utils/requireRole'
import { uuidParam } from '../../../../utils/testStructure'
import { scoringDraft, scoringFail } from '../../../../utils/scoring'
import { applyScoringChange, validateAlertRule, validateWeight } from '#shared/utils/scoringConfig'
import type { ScoringChange } from '#shared/utils/scoringConfig'
import { ALERT_LEVELS } from '#shared/utils/alerts'
import { TEST_1_CODE } from '#shared/utils/test1'

const DIRECTIONS = ['higher_is_risk', 'higher_is_protective', 'neutral']

const refuse = (code: string): never => {
  throw createError({ statusCode: 422, statusMessage: 'Cambio no válido', data: { code } })
}

/**
 * HU010 CA-01: saves a question's weight, direction or alert rule in the draft (401/403);
 * 404; 422 `invalid_change`, `invalid_weight`, `incompatible_operator` or `incompatible_value`.
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const id = uuidParam(event, 'id')
  const body = await readBody<ScoringChange | null>(event)
  const draft = await scoringDraft(event)

  const { data: question, error } = await draft.client.from('questions')
    .select('code, type, tests!inner(code), options:question_options(value)').eq('id', id).maybeSingle()
  if (error) scoringFail()
  if (!question || (question.tests as unknown as { code: string }).code !== TEST_1_CODE) {
    throw createError({ statusCode: 404, statusMessage: 'Pregunta no encontrada' })
  }

  const change: ScoringChange = {}
  if (body?.weight !== undefined) {
    if (!validateWeight(body.weight).valid) refuse('invalid_weight')
    change.weight = body.weight
  }
  if (body?.direction !== undefined) {
    if (!DIRECTIONS.includes(body.direction)) refuse('invalid_change')
    change.direction = body.direction
  }
  if (body?.rule !== undefined) {
    if (body.rule) {
      const { expression, level, message } = body.rule
      if (!ALERT_LEVELS.includes(level) || !message?.es?.trim() || !expression) refuse('invalid_change')
      // The rule is always about the question being edited.
      const own = { ...expression, code: question.code }
      const checked = validateAlertRule(own, question)
      if (!checked.valid) refuse(checked.code!)
      change.rule = { expression: own, level, message }
    }
    else change.rule = null
  }
  if (!Object.keys(change).length) refuse('invalid_change')

  await draft.save(applyScoringChange(draft.document, question.code, change))
  return { saved: true }
})
