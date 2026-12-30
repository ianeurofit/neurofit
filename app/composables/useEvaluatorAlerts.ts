import type { EvaluatorAlert } from '#shared/utils/alerts'

/** HU036 CA-03: the active alerts of the assessments of the signed-in evaluator's patients. */
export function useEvaluatorAlerts() {
  const { data, status, refresh } = useFetch<{ alerts: EvaluatorAlert[] }>('/api/evaluator/alerts', {
    key: 'evaluator-alerts',
    default: () => ({ alerts: [] }),
  })

  const alerts = computed(() => data.value?.alerts ?? [])
  const pending = computed(() => status.value === 'pending')
  const hasError = computed(() => status.value === 'error')

  return { alerts, pending, hasError, refresh }
}
