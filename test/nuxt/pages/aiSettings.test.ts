import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import AiSettingsPage from '~/pages/dashboard/ia.vue'

describe('AI settings page', () => {
  it('T-HU045-07 warns and does not let activate without a key', async () => {
    await useNuxtApp().$i18n.setLocale('es')
    registerEndpoint('/api/admin/ai-settings', () => ({
      settings: null, hasKey: false,
      providers: [{ id: 'anthropic', name: 'Anthropic (Claude)', keyEnv: 'ANTHROPIC_API_KEY', regions: ['global', 'us'], hasKey: false }],
    }))
    registerEndpoint('/api/admin/ai-settings/models', () => [{ id: 'claude-opus-5-6', name: 'Claude Opus 5.6' }])
    const wrapper = await mountSuspended(AiSettingsPage)

    await vi.waitFor(() => expect(wrapper.find('[data-test="missing-key"]').exists()).toBe(true))
    expect(wrapper.find('[data-test="api-key"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="activate"]').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).not.toMatch(/ai\.settings\./)
  })
})
