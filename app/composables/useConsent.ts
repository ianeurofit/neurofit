import { hasValidConsent } from '#shared/utils/consent'
import type { AcceptedConsent, ConsentVersion } from '#shared/utils/consent'
import { ROLE_HOME } from '#shared/utils/roles'

export type ConsentResult = { ok: true } | { ok: false, code: string }

interface ServerError { data?: { data?: { code?: string } } }

/**
 * HU002: the consent in force, the versions the patient accepted, and accepting or rejecting it.
 * Rejecting writes nothing and goes back to the patient panel (RF-04).
 */
export function useConsent() {
  const localePath = useLocalePath()

  const currentFetch = useFetch<ConsentVersion>('/api/consents/current', { key: 'consent-current' })
  const acceptedFetch = useFetch<{ consents: AcceptedConsent[] }>('/api/consents/me', {
    key: 'consent-accepted',
    default: () => ({ consents: [] }),
  })

  const current = computed(() => currentFetch.data.value ?? null)
  const accepted = computed(() => acceptedFetch.data.value?.consents ?? [])
  const pending = computed(() => currentFetch.status.value === 'pending' || currentFetch.status.value === 'idle')
  /** The code of the failure: `no_consent_version` when nothing is published yet. */
  const errorCode = computed(() => {
    if (currentFetch.status.value !== 'error') return null
    const error = currentFetch.error.value as { statusCode?: number, data?: { data?: { code?: string } } } | null
    return error?.data?.data?.code ?? (error?.statusCode === 404 ? 'no_consent_version' : 'unknown')
  })
  const isValid = computed(() => hasValidConsent(accepted.value, current.value?.version ?? null))
  const accepting = ref(false)

  async function refresh() {
    await Promise.all([currentFetch.refresh(), acceptedFetch.refresh()])
  }

  /** RF-03: accepts the version in force and, when given, links it to the assessment. */
  async function accept(assessmentId?: string): Promise<ConsentResult> {
    if (!current.value) return { ok: false, code: 'no_consent_version' }
    accepting.value = true
    try {
      await $fetch('/api/consents', {
        method: 'POST',
        body: { version: current.value.version, ...(assessmentId ? { assessmentId } : {}) },
      })
      await acceptedFetch.refresh()
      return { ok: true }
    }
    catch (error) {
      return { ok: false, code: (error as ServerError).data?.data?.code ?? 'unknown' }
    }
    finally {
      accepting.value = false
    }
  }

  /** RF-04: no request; back to the patient panel. */
  async function reject() {
    await navigateTo(localePath(ROLE_HOME.user))
  }

  return { current, accepted, pending, errorCode, isValid, accepting, refresh, accept, reject }
}
