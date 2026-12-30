import type { ResultView } from '~~/server/utils/results'

/** HU020: the results of an assessment; computes them the first time they are asked for. */
export function useResults(assessmentId: string) {
  const url = `/api/assessments/${assessmentId}/results`
  const { data, status, error, refresh } = useAsyncData(`results-${assessmentId}`, async () => {
    const request = useRequestFetch()
    try {
      return await request<ResultView>(url)
    }
    catch (failure) {
      if ((failure as { statusCode?: number }).statusCode !== 404) throw failure
      await request(url, { method: 'POST' })
      return await request<ResultView>(url)
    }
  })

  const result = computed(() => data.value ?? null)
  const pending = computed(() => status.value === 'pending' || status.value === 'idle')
  // Not completed, not visible or without a scoring model: there is nothing to retry.
  const unavailable = computed(() => [403, 404, 409, 422].includes(error.value?.statusCode ?? 0))
  const failed = computed(() => !!error.value && !unavailable.value)

  return { result, pending, unavailable, failed, refresh }
}
