import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import EvaluationPage from '~/pages/dashboard/evaluacion/[id].vue'
import type { AssessmentView, FormQuestion } from '#shared/types/assessment'

const ID = 'a0000000-0000-0000-0000-000000000022'
const base = `/api/assessments/${ID}`

mockNuxtImport('useRoute', () => () => ({ params: { id: ID }, query: {}, path: `/dashboard/evaluacion/${ID}`, name: 'dashboard-evaluacion-id', meta: {} }))

const q = (code: string, sectionId: string, extra: Partial<FormQuestion> = {}): FormQuestion => ({
  id: `id-${code}`, sectionId, code, prompt: { es: `Pregunta ${code}` }, type: 'true_false', config: {}, required: true,
  allowsDecline: false, position: 1, dependsOn: null, options: [], ...extra,
})

let current: AssessmentView
let completes: number

function view(status: AssessmentView['assessment']['status'] = 'in_progress'): AssessmentView {
  return {
    assessment: { id: ID, patientId: 'p1', status, testId: 't1', testVersion: 1, startedAt: null, completedAt: status === 'completed' ? '2026-11-24T10:00:00Z' : null },
    test: { code: 'TEST_1', title: { es: 'Evaluación inicial' } },
    sections: [{ id: 's1', code: 'DAT', title: { es: 'Datos básicos' }, position: 1 }, { id: 's2', code: 'MEM', title: { es: 'Memoria' }, position: 2 }],
    questions: [q('DAT_009', 's1'), q('MEM_001', 's2')],
    answers: [],
  }
}

describe('dashboard/evaluacion/[id]', () => {
  // auto-animate never ends its animations in happy-dom; with "reduce motion" it does not run.
  beforeAll(() => {
    const matchMedia = window.matchMedia.bind(window)
    vi.spyOn(window, 'matchMedia').mockImplementation(query => (query.includes('prefers-reduced-motion')
      ? { ...matchMedia(query), matches: true, media: query }
      : matchMedia(query)))
  })

  beforeEach(async () => {
    clearNuxtData()
    document.body.innerHTML = ''
    await useNuxtApp().$i18n.setLocale('es')
    current = view()
    completes = 0
    registerEndpoint(base, () => current)
    for (const code of ['DAT_009', 'MEM_001']) {
      registerEndpoint(`${base}/answers/${code}`, { method: 'PUT', handler: () => ({ questionCode: code, value: true, state: 'answered', answeredAt: '' }) })
    }
    registerEndpoint(`${base}/complete`, { method: 'POST', handler: () => (completes++, { id: ID, status: 'completed', completedAt: '2026-11-24T10:00:00Z' }) })
  })

  it('HU011 CA-01 shows one section per screen with "Módulo 1 de 2" and its questions', async () => {
    const wrapper = await mountSuspended(EvaluationPage)

    await vi.waitFor(() => expect(wrapper.find('[data-test="progress"]').text()).toContain('Módulo 1 de 2'))
    expect(wrapper.find('[data-test="section-title"]').text()).toBe('Datos básicos')
    expect(wrapper.findAll('[data-test="question-field"]').map(item => item.attributes('data-code'))).toEqual(['DAT_009'])
    expect(wrapper.text()).not.toMatch(/assessment\.form\./)
  })

  it('HU011 CA-05 next and previous move between sections', async () => {
    const wrapper = await mountSuspended(EvaluationPage)
    await vi.waitFor(() => expect(wrapper.find('[data-test="next"]').exists()).toBe(true))

    await wrapper.find('[data-test="next"]').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-test="section-title"]').text()).toBe('Memoria'))
    expect(wrapper.find('[data-test="finish"]').exists()).toBe(true)

    await wrapper.find('[data-test="previous"]').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-test="section-title"]').text()).toBe('Datos básicos'))
  })

  it('HU011 CA-06 finishing with pending questions lists them and jumps to one', async () => {
    const wrapper = await mountSuspended(EvaluationPage)
    await vi.waitFor(() => expect(wrapper.find('[data-test="next"]').exists()).toBe(true))
    await wrapper.find('[data-test="next"]').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-test="finish"]').exists()).toBe(true))

    await wrapper.find('[data-test="finish"]').trigger('click')

    await vi.waitFor(() => expect(wrapper.find('[data-test="pending"]').exists()).toBe(true))
    expect(wrapper.findAll('[data-test="pending-link"]').map(link => link.text())).toEqual(['Pregunta DAT_009', 'Pregunta MEM_001'])
    expect(completes).toBe(0)

    await wrapper.findAll('[data-test="pending-link"]')[0]!.trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-test="section-title"]').text()).toBe('Datos básicos'))
  })

  it('HU011 CA-08 a completed assessment shows the thank-you screen with the disclaimer and no questions', async () => {
    current = view('completed')
    const wrapper = await mountSuspended(EvaluationPage)

    await vi.waitFor(() => expect(wrapper.find('[data-test="finish-screen"]').exists()).toBe(true))
    expect(wrapper.text()).toContain('¡Gracias por completar tu evaluación!')
    expect(wrapper.find('[data-test="results-disclaimer"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="question-field"]').exists()).toBe(false)
  })

  it('HU011 shows an error with retry, and not found for an assessment the user cannot see', async () => {
    registerEndpoint(base, () => {
      throw createError({ statusCode: 500 })
    })
    const failing = await mountSuspended(EvaluationPage)
    await vi.waitFor(() => expect(failing.text()).toContain('No pudimos cargar tu evaluación.'))
    expect(failing.text()).toContain('Reintentar')

    clearNuxtData()
    registerEndpoint(base, () => {
      throw createError({ statusCode: 404, data: { code: 'assessment_not_found' } })
    })
    const missing = await mountSuspended(EvaluationPage)
    await vi.waitFor(() => expect(missing.text()).toContain('No encontramos esta evaluación.'))
  })
})
