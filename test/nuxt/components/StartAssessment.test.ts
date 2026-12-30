import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readBody } from 'h3'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import StartAssessment from '~/components/assessment/StartAssessment.vue'

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }))
mockNuxtImport('navigateTo', () => navigate)

const text = (value: string) => ({ es: value, en: value })
const body = { noDiagnosis: text('No es un diagnóstico.'), dataUse: text('Datos.'), aiProvider: text('IA.'), rights: text('Derechos.') }
let accepted: unknown[]
let starts: Array<Record<string, unknown>>

describe('StartAssessment', () => {
  beforeEach(async () => {
    clearNuxtData()
    document.body.innerHTML = ''
    navigate.mockReset()
    await useNuxtApp().$i18n.setLocale('es')
    accepted = [{ id: 'c1', version: '1.0.0', accepted_at: '2026-11-23T10:00:00Z', body }]
    starts = []
    registerEndpoint('/api/consents/current', () => ({ version: '1.0.0', published_at: '2026-11-23T00:00:00Z', body }))
    registerEndpoint('/api/consents/me', () => ({ consents: accepted }))
    registerEndpoint('/api/tests', () => [
      { id: 'other', code: 'OTHER', title: { es: 'Otro' }, version: 1, status: 'published' },
      { id: 'test-1', code: 'TEST_1', title: { es: 'Evaluación inicial' }, version: 1, status: 'published' },
    ])
    registerEndpoint('/api/assessments', {
      method: 'POST',
      handler: async (event) => {
        starts.push(await readBody(event))
        return { id: 'a-new', created: true }
      },
    })
  })

  it('HU011 with the consent accepted it starts the Test 1 and opens the form', async () => {
    const wrapper = await mountSuspended(StartAssessment)
    await vi.waitFor(() => expect(wrapper.find('[data-test="start"]').attributes('disabled')).toBeUndefined())

    await wrapper.find('[data-test="start"]').trigger('click')

    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/^(\/en)?\/dashboard\/evaluacion\/a-new$/)))
    expect(starts).toEqual([{ testId: 'test-1' }])
  })

  it('HU002 CA-01 without consent it shows the consent first and does not start', async () => {
    accepted = []
    const wrapper = await mountSuspended(StartAssessment)
    await vi.waitFor(() => expect(wrapper.find('[data-test="start"]').attributes('disabled')).toBeUndefined())

    await wrapper.find('[data-test="start"]').trigger('click')

    await vi.waitFor(() => expect(document.body.textContent).toContain('Consentimiento informado'))
    expect(starts).toEqual([])
  })

  it('HU011 without a published test there is nothing to start', async () => {
    registerEndpoint('/api/tests', () => [])
    const wrapper = await mountSuspended(StartAssessment)

    await vi.waitFor(() => expect(wrapper.text()).toContain('Todavía no hay una evaluación disponible.'))
    expect(wrapper.find('[data-test="start"]').attributes('disabled')).toBeDefined()
  })
})
