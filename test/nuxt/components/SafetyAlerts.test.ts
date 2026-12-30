import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import SafetyAlerts from '~/components/dashboard/SafetyAlerts.vue'

registerEndpoint('/api/admin/safety-events', () => ({
  events: [{ id: 'e1', assessmentId: 'a1', patientName: 'Ana', reason: 'self_harm', createdAt: '2026-12-30T10:00:00Z', reviewedAt: null }],
}))

describe('DashboardSafetyAlerts', () => {
  it('lists the alerts with who, why and the button to review', async () => {
    await useNuxtApp().$i18n.setLocale('es')
    const wrapper = await mountSuspended(SafetyAlerts)
    await flushPromises()

    expect(wrapper.text()).toContain('Ana')
    expect(wrapper.find('[data-test="review-e1"]').exists()).toBe(true)
    expect(wrapper.text()).not.toMatch(/safety\./)
  })
})
