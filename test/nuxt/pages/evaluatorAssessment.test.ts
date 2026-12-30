import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { readBody } from 'h3'
import EvaluatorPage from '~/pages/dashboard/pacientes/[patientId]/evaluacion/[id].vue'
import SectionStep from '~/components/assessment/SectionStep.vue'
import QuestionField from '~/components/assessment/QuestionField.vue'
import type { AssessmentView, FormQuestion } from '#shared/types/assessment'

const ID = 'a0000000-0000-0000-0000-000000000012'
const PATIENT = 'c0000000-0000-0000-0000-000000000012'
const base = `/api/assessments/${ID}`

const params = { patientId: PATIENT, id: ID }
mockNuxtImport('useRoute', () => () => ({ params, query: {}, path: `/dashboard/pacientes/${params.patientId}/evaluacion/${ID}`, name: 'dashboard-pacientes-patientId-evaluacion-id', meta: {} }))

const q = (code: string, sectionId: string, extra: Partial<FormQuestion> = {}): FormQuestion => ({
  id: `id-${code}`, sectionId, code, prompt: { es: `Pregunta ${code}` }, type: 'true_false', config: {}, required: true,
  allowsDecline: false, position: 1, dependsOn: null, options: [], ...extra,
})

let current: AssessmentView
let saved: Array<{ code: string, body: unknown }>
let notes: Array<{ sectionId: string, body: unknown }>

function view(): AssessmentView {
  return {
    assessment: { id: ID, patientId: PATIENT, status: 'in_progress', testId: 't1', testVersion: 1, startedAt: null, completedAt: null },
    test: { code: 'TEST_1', title: { es: 'Evaluación inicial' } },
    sections: [{ id: 's1', code: 'DAT', title: { es: 'Datos básicos' }, position: 1 }, { id: 's2', code: 'MEM', title: { es: 'Memoria' }, position: 2 }],
    questions: [q('DAT_009', 's1'), q('DAT_010', 's1', { position: 2 }), q('MEM_001', 's2')],
    answers: [{ questionCode: 'DAT_009', value: true, state: 'answered', source: 'form' }],
  }
}

describe('dashboard/pacientes/[patientId]/evaluacion/[id]', () => {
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
    params.patientId = PATIENT
    current = view()
    saved = []
    notes = []
    registerEndpoint(base, () => current)
    registerEndpoint(`${base}/notes`, () => ({ notes: [{ sectionId: 's2', note: 'Previa', updatedAt: '2026-11-24T09:00:00Z' }] }))
    for (const code of ['DAT_009', 'DAT_010', 'MEM_001']) {
      registerEndpoint(`${base}/answers/${code}`, {
        method: 'PUT',
        handler: async (event) => {
          const body = await readBody(event)
          saved.push({ code, body })
          return { questionCode: code, value: body.value, state: 'answered', source: 'evaluator', answeredAt: '' }
        },
      })
    }
    for (const sectionId of ['s1', 's2']) {
      registerEndpoint(`${base}/sections/${sectionId}/note`, {
        method: 'PUT',
        handler: async (event) => {
          const body = await readBody(event)
          notes.push({ sectionId, body })
          return { sectionId, note: body.note, updatedAt: '2026-11-24T10:00:00Z' }
        },
      })
    }
  })

  it('T-HU012-01 the evaluator page uses SectionStep and QuestionField, the same form as the patient', async () => {
    const wrapper = await mountSuspended(EvaluatorPage)

    await vi.waitFor(() => expect(wrapper.findComponent(SectionStep).exists()).toBe(true))
    expect(wrapper.findAllComponents(QuestionField).length).toBe(2)
    expect(wrapper.find('[data-test="section-title"]').text()).toBe('Datos básicos')
    expect(wrapper.find('[data-test="evaluator-banner"]').exists()).toBe(true)
    expect(wrapper.text()).not.toMatch(/assessment\.(evaluator|form)\./)
  })

  it('CA-04 each answer shows its source; the evaluator edits the answer of the patient and it saves as evaluator', async () => {
    const wrapper = await mountSuspended(EvaluatorPage)
    await vi.waitFor(() => expect(wrapper.find('[data-code="DAT_009"] [data-test="answer-source"]').exists()).toBe(true))
    expect(wrapper.find('[data-code="DAT_009"] [data-test="answer-source"]').text()).toBe('Respondió el paciente')
    expect(wrapper.find('[data-code="DAT_010"] [data-test="answer-source"]').exists()).toBe(false)

    const no = wrapper.find('[data-code="DAT_009"]').findAll('[role="radio"]').find(button => button.text() === 'No')!
    await no.trigger('click')

    await vi.waitFor(() => expect(saved).toEqual([{ code: 'DAT_009', body: { value: false } }]), { timeout: 2000 })
    await vi.waitFor(() => expect(wrapper.find('[data-code="DAT_009"] [data-test="answer-source"]').text()).toBe('Registró el evaluador'))
  })

  it('CA-05 a clinical note per section, marked as not visible to the patient, is saved', async () => {
    const wrapper = await mountSuspended(EvaluatorPage)
    await vi.waitFor(() => expect(wrapper.find('[data-test="section-note"]').exists()).toBe(true))
    expect(wrapper.find('[data-test="section-note"]').text()).toContain('No visible para el paciente')

    await wrapper.find('[data-test="section-note-input"]').setValue('Se distrae con facilidad.')
    await wrapper.find('[data-test="section-note-save"]').trigger('click')

    await vi.waitFor(() => expect(notes).toEqual([{ sectionId: 's1', body: { note: 'Se distrae con facilidad.' } }]))
    await vi.waitFor(() => expect(wrapper.find('[data-test="section-note-status"]').text()).toContain('Observación guardada'))
  })

  it('CA-06 resuming loads the stored note of the section', async () => {
    current = { ...view(), answers: [...view().answers, { questionCode: 'DAT_010', value: false, state: 'answered', source: 'evaluator' }] }
    const wrapper = await mountSuspended(EvaluatorPage)

    await vi.waitFor(() => expect(wrapper.find('[data-test="section-title"]').text()).toBe('Memoria'))
    await vi.waitFor(() => expect((wrapper.find('[data-test="section-note-input"]').element as HTMLTextAreaElement).value).toBe('Previa'))
  })

  it('CA-02 an assessment of another patient is shown as not found', async () => {
    params.patientId = 'c0000000-0000-0000-0000-000000000099'
    const wrapper = await mountSuspended(EvaluatorPage)

    await vi.waitFor(() => expect(wrapper.find('[data-test="not-found"]').exists()).toBe(true))
    expect(wrapper.findComponent(SectionStep).exists()).toBe(false)
  })
})
