import type { ReminderView } from '~~/server/utils/resultDeps'
import type { RecommendationPlan } from '#shared/utils/plan'

export interface PlanView {
  plan: RecommendationPlan | null
  audience: 'patient' | 'evaluator'
  canEdit: boolean
  reminders: ReminderView[]
}

/** HU023: the recommendation plan of an assessment, its reminders and the evaluator's edits. */
export function usePlan(assessmentId: string) {
  const url = `/api/assessments/${assessmentId}/plan`
  const { data, status, error, refresh } = useAsyncData(`plan-${assessmentId}`, () => useRequestFetch()<PlanView>(url))

  async function toggleReminder(id: string, enabled: boolean) {
    await $fetch(`/api/reminders/${id}`, { method: 'PATCH', body: { enabled } })
    await refresh()
  }

  async function saveGoal(goal: { id: string, goal: string, action: string }) {
    await $fetch(url, { method: 'PATCH', body: { goals: [goal] } })
    await refresh()
  }

  return {
    view: computed(() => data.value ?? null),
    pending: computed(() => status.value === 'pending' || status.value === 'idle'),
    failed: computed(() => !!error.value),
    refresh,
    toggleReminder,
    saveGoal,
  }
}
