import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { rapidDecline } from '../../fixtures/alertRules'
import EvaluatorPage from '~/pages/dashboard/evaluador.vue'

mockNuxtImport('useSupabaseClient', () => () => ({
  from: () => ({ select: () => ({ eq: () => ({ order: async () => ({ data: [], error: null }) }) }) }),
}))

const alert = { code: rapidDecline.code, level: rapidDecline.level, message: rapidDecline.message, patientName: 'Carlos Gómez', assessedAt: '2026-11-20T10:00:00Z' }

describe('dashboard/evaluador · alertas', () => {
  beforeEach(() => {
    clearNuxtData()
  })

  it('HU036 CA-03 shows the alerts of the evaluator with the disclaimer', async () => {
    registerEndpoint('/api/evaluator/alerts', () => ({ alerts: [alert] }))

    const wrapper = await mountSuspended(EvaluatorPage)

    await vi.waitFor(() => expect(wrapper.findAll('[data-test="alert-item"]')).toHaveLength(1))
    expect(wrapper.text()).toContain('Alertas')
    expect(wrapper.text()).toContain('Carlos Gómez')
    expect(wrapper.find('[data-test="results-disclaimer"]').exists()).toBe(true)
  })

  it('HU036 shows the empty state when no assessment raised an alert', async () => {
    registerEndpoint('/api/evaluator/alerts', () => ({ alerts: [] }))

    const wrapper = await mountSuspended(EvaluatorPage)

    await vi.waitFor(() => expect(wrapper.text()).toContain('No hay alertas activas.'))
  })

  it('HU036 shows an error with a retry button when the alerts cannot be loaded', async () => {
    registerEndpoint('/api/evaluator/alerts', () => {
      throw createError({ statusCode: 500 })
    })

    const wrapper = await mountSuspended(EvaluatorPage)

    await vi.waitFor(() => expect(wrapper.text()).toContain('No pudimos cargar las alertas.'))
    expect(wrapper.text()).toContain('Reintentar')
  })
})
