import { requireRole } from '../../../../utils/requireRole'
import { uuidParam } from '../../../../utils/testStructure'
import { findTest, loadTestTree } from '../../../../utils/testLifecycle'
import { scoringDraft } from '../../../../utils/scoring'
import { parseScoringModel } from '#shared/utils/scoringModel'
import { TEST_1_CODE } from '#shared/utils/test1'

/** HU010: each question with its weight, direction and alert rule, as the draft has them. */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['superuser'])
  const { client, test } = await findTest(event, uuidParam(event, 'id'))
  if (test.code !== TEST_1_CODE) return { supported: false as const }

  const [tree, draft] = await Promise.all([loadTestTree(client, test), scoringDraft(event)])
  const model = parseScoringModel(draft.document)

  return {
    supported: true as const,
    version: draft.current.version,
    preliminary: draft.current.preliminary,
    hasDraft: draft.draftId !== null,
    questions: tree.sections.flatMap(section => section.questions).map((question) => {
      const rule = model.rules.find(item => item.code === `Q_${question.code}`)
      return {
        id: question.id!,
        code: question.code,
        prompt: question.prompt,
        type: question.type,
        options: question.options.map(option => ({ value: option.value, label: option.label })),
        weight: model.weights[question.code] ?? null,
        direction: model.directions[question.code] ?? question.direction,
        rule: rule ? { expression: rule.expression, level: rule.level, message: rule.message } : null,
        modelAlert: model.alerts.find(alert => alert.code === question.code)?.labels ?? null,
      }
    }),
  }
})
