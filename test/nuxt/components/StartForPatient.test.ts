import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readBody } from 'h3'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import StartForPatient from '~/components/assessment/StartForPatient.vue'

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }))
mockNuxtImport('navigateTo', () => navigate)

let starts: Array<Record<string, unknown>>
let answer: () => unknown

describe('StartForPatient', () => {
  beforeEach(async () => {
    clearNuxtData()
    document.body.innerHTML = ''
    navigate.mockReset()
    await useNuxtApp().$i18n.setLocale('es')
    starts = []
    answer = () => ({ id: 'a-new', created: true })
    registerEndpoint('/api/tests', () => [
      { id: 'other', code: 'OTHER', title: { es: 'Otro' }, version: 1, status: 'published' },
      { id: 'test-1', code: 'TEST_1', title: { es: 'Evaluación inicial' }, version: 1, status: 'published' },
    ])
    registerEndpoint('/api/assessments', {
      method: 'POST',
      handler: async (event) => {
        starts.push(await readBody(event))
        return answer()
      },
    })
  })

  it('HU012 CA-01 starts (or resumes) the Test 1 of the patient and opens the evaluator form', async () => {
    const wrapper = await mountSuspended(StartForPatient, { props: { patientId: 'p1', patientName: 'Carlos' } })
    expect(wrapper.find('[data-test="evaluate"]').attributes('aria-label')).toContain('Carlos')

    await wrapper.find('[data-test="evaluate"]').trigger('click')

    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/^(\/en)?\/dashboard\/pacientes\/p1\/evaluacion\/a-new$/)))
    expect(starts).toEqual([{ testId: 'test-1', patientId: 'p1' }])
  })

  it('HU002 without the consent of the patient it says so and opens nothing', async () => {
    answer = () => {
      throw createError({ statusCode: 409, statusMessage: 'consent_required', data: { code: 'consent_required' } })
    }
    const wrapper = await mountSuspended(StartForPatient, { props: { patientId: 'p1', patientName: 'Carlos' } })

    await wrapper.find('[data-test="evaluate"]').trigger('click')

    await vi.waitFor(() => expect(wrapper.find('[data-test="evaluate-error"]').text()).toContain('El paciente aún no ha aceptado el consentimiento'))
    expect(navigate).not.toHaveBeenCalled()
  })
})
