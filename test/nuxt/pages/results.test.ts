import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError } from 'h3'
import ResultsPage from '~/pages/dashboard/resultados/[id].vue'
import ResultsDisclaimer from '~/components/results/ResultsDisclaimer.vue'

const ID = 'a0000000-0000-0000-0000-000000000020'
const URL = `/api/assessments/${ID}/results`
mockNuxtImport('useRoute', () => () => ({ params: { id: ID }, query: {}, path: `/dashboard/resultados/${ID}`, name: 'dashboard-resultados-id', meta: {} }))

const view = {
  generatedAt: '2026-12-30T00:00:00Z',
  audience: 'patient',
  index: { overall: 40, level: 'yellow', areas: {}, subindices: { cognitive: 40, brain_health: 30, functional: 0 }, completeness: 1, preliminary: true, modelVersion: '0' },
  findings: [{ domain: 'MEM', level: 'orange', score: 60, evidence: [] }],
  alerts: [{ code: 'A', level: 'orange', message: { es: 'Los cambios empeoraron rápido' } }],
  factors: { cognitive_signals: [], future_risk: { modifiable: [], non_modifiable: [], protective: [], informative: [] } },
}

describe('dashboard/resultados/[id]', () => {
  beforeEach(async () => {
    clearNuxtData()
    await useNuxtApp().$i18n.setLocale('es')
  })

  it('T-HU020-07 shows the findings with the disclaimer and the alerts first', async () => {
    registerEndpoint(URL, { method: 'GET', handler: () => view })
    const wrapper = await mountSuspended(ResultsPage)
    await vi.waitFor(() => expect(wrapper.text()).toContain('Los cambios empeoraron rápido'))
    expect(wrapper.findComponent(ResultsDisclaimer).exists()).toBe(true)

    const text = wrapper.text()
    expect(text.indexOf('Los cambios empeoraron rápido')).toBeLessThan(text.indexOf('Memoria'))
    expect(text).not.toMatch(/results\.(findings|levels)\./)
  })

  it('computes the results when a completed assessment has none yet', async () => {
    let computed = false
    registerEndpoint(URL, { method: 'GET', handler: () => {
      if (!computed) throw createError({ statusCode: 404, data: { code: 'results_not_found' } })
      return view
    } })
    registerEndpoint(URL, { method: 'POST', handler: () => {
      computed = true
      return { created: true }
    } })

    const wrapper = await mountSuspended(ResultsPage)

    await vi.waitFor(() => expect(wrapper.text()).toContain('Los cambios empeoraron rápido'))
  })
})
