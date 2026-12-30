import type { PlanText, RecommendationPlan } from '../../shared/utils/plan'
import { assertNoDiagnosis } from '../../shared/utils/safety'
import { answerError } from './answers'

// HU023 RF-05: the evaluator adjusts the plan. A stored result never changes (D-12), so an
// edit adds a new row and the previous version stays.

export interface PlanRow { recommendation_plan: RecommendationPlan | null }

export interface EditDeps<Row extends PlanRow> {
  /** Read with the caller's session: null when they may not see the assessment. */
  latest: (assessmentId: string) => Promise<Row | null>
  insertVersion: (previous: Row, plan: RecommendationPlan) => Promise<void>
}

interface GoalChange extends PlanText { id: string }

function parseChanges(body: unknown): GoalChange[] {
  const goals = (body as { goals?: unknown } | null)?.goals
  if (!Array.isArray(goals) || !goals.length) answerError(422, 'invalid_plan_change')

  return goals.map((item: Partial<Record<keyof GoalChange, unknown>> | null) => {
    const [id, goal, action] = [item?.id, item?.goal, item?.action].map(value => (typeof value === 'string' ? value.trim() : ''))
    if (!id || !goal || !action || goal.length > 200 || action.length > 1000) answerError(422, 'invalid_plan_change')
    if (!assertNoDiagnosis(`${goal}. ${action}`).safe) answerError(422, 'diagnosis_not_allowed')
    return { id, goal, action }
  })
}

export async function editPlan<Row extends PlanRow>(deps: EditDeps<Row>, assessmentId: string, body: unknown, editor: string): Promise<RecommendationPlan> {
  const changes = parseChanges(body)
  const row = await deps.latest(assessmentId)
  const previous = row?.recommendation_plan
  if (!row || !previous) answerError(404, 'plan_not_found')
  if (changes.some(change => !previous.goals.some(goal => goal.id === change.id))) answerError(422, 'invalid_plan_change')

  const plan: RecommendationPlan = {
    ...previous,
    // What the evaluator wrote is shown as is, whatever the language of the reader.
    goals: previous.goals.map((goal) => {
      const change = changes.find(item => item.id === goal.id)
      if (!change) return goal
      const text = { goal: change.goal, action: change.action }
      return { ...goal, text: { es: text, en: text } }
    }),
    editedBy: editor,
    editedAt: new Date().toISOString(),
  }
  await deps.insertVersion(row, plan)
  return plan
}
