import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import Scoring from '~/pages/dashboard/tests/[id]/puntaje.vue'
import Templates from '~/pages/dashboard/plantillas.vue'

mockNuxtImport('useRoute', () => () => ({ params: { id: 't1' }, query: {}, path: '/dashboard/tests/t1/puntaje', name: 'dashboard-tests-id-puntaje', meta: {} }))

const question = {
  id: 'q1', code: 'MEM_009', prompt: { es: '¿Repite preguntas?' }, type: 'true_false', options: [],
  weight: 3, direction: 'higher_is_risk', rule: null, modelAlert: ['Siempre'],
}

describe('HU010 pages', () => {
  beforeEach(async () => {
    clearNuxtData()
    await useNuxtApp().$i18n.setLocale('es')
  })

  it('lists each question with its weight and opens its editor', async () => {
    registerEndpoint('/api/admin/tests/t1/scoring', () => ({ supported: true, version: '1.0.0', preliminary: true, hasDraft: false, questions: [question] }))
    const wrapper = await mountSuspended(Scoring)
    await vi.waitFor(() => expect(wrapper.text()).toContain('¿Repite preguntas?'))
    await wrapper.find('[data-test="edit-MEM_009"]').trigger('click')

    expect(wrapper.find('form input[type="number"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="publish-minor"]').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).not.toMatch(/scoring\./)
  })

  it('lists the templates and opens an empty one', async () => {
    const text = { goal: 'Camina', action: 'Cada día' }
    registerEndpoint('/api/admin/recommendation-templates', () => [{ id: 'p1', factor: 'sleep', horizon_days: 30, body: { es: text, en: text }, status: 'approved' }])
    const wrapper = await mountSuspended(Templates)
    await vi.waitFor(() => expect(wrapper.text()).toContain('Camina'))
    await wrapper.find('[data-test="new-template"]').trigger('click')

    expect(wrapper.findAll('form textarea')).toHaveLength(2)
    expect(wrapper.text()).not.toMatch(/templates\./)
  })
})
