import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ConditionSimulator from '~/components/admin/tests/ConditionSimulator.vue'
import type { QuestionDetail, SectionSummary } from '#shared/types/assessment'

const option = (value: string, es: string) => ({ value, label: { es }, score: null, isExclusive: false })

const question = (code: string, position: number, extra: Partial<QuestionDetail>): QuestionDetail => ({
  id: `id-${code}`, test_id: 't1', section_id: 's1', code, prompt: { es: `Texto ${code}` }, type: 'true_false', config: {},
  required: true, allows_decline: false, position, variable: null, direction: 'neutral', weight: null, source: null,
  conversational_hint: null, doc_ref: null, clinical_note: null, depends_on: null, active: true, options: [], ...extra,
})

const sections = [{ id: 's1', code: 'DAT', title: { es: 'Datos' }, position: 1 }] as unknown as SectionSummary[]

const questions = [
  question('DAT_009', 1, {}),
  question('DAT_010', 2, { type: 'single_choice', options: [option('familia', 'Familia'), option('pareja', 'Pareja')], depends_on: { questionCode: 'DAT_009', op: 'eq', value: false } }),
  question('HIS_001', 3, {
    type: 'multiple_choice', config: { exclusiveValues: ['ninguna'] },
    options: [option('diabetes', 'Diabetes'), option('hipertension', 'Hipertensión'), { ...option('ninguna', 'Ninguna'), isExclusive: true }],
  }),
  question('OLD_001', 4, { active: false }),
]

const mount = () => mountSuspended(ConditionSimulator, { props: { sections, questions } })

const codes = (wrapper: Awaited<ReturnType<typeof mount>>) =>
  wrapper.findAll('[data-test="sim-question"]').map(item => item.attributes('data-code'))

const pick = (wrapper: Awaited<ReturnType<typeof mount>>, code: string, value: string) =>
  wrapper.find(`[data-code="${code}"] [data-test="sim-option"][data-value="${value}"]`).trigger('click')

describe('ConditionSimulator', () => {
  // auto-animate keeps a removed row in the DOM while it fades out, and happy-dom never ends the
  // animation. With "reduce motion" (which auto-animate respects) rows leave at once.
  beforeAll(() => {
    const matchMedia = window.matchMedia.bind(window)
    vi.spyOn(window, 'matchMedia').mockImplementation(query => (query.includes('prefers-reduced-motion')
      ? { ...matchMedia(query), matches: true, media: query }
      : matchMedia(query)))
  })

  it('HU032 shows only the active questions whose condition holds, and the count', async () => {
    const wrapper = await mount()

    expect(codes(wrapper)).toEqual(['DAT_009', 'HIS_001'])
    expect(wrapper.find('[data-test="sim-count"]').text()).toContain('2')
    expect(wrapper.text()).not.toMatch(/tests\.questions\.simulator\.[a-z]/)
  })

  it('HU032 CA-01 answering DAT_009 = No shows DAT_010; Sí hides it again', async () => {
    const wrapper = await mount()

    await pick(wrapper, 'DAT_009', 'false')
    expect(codes(wrapper)).toEqual(['DAT_009', 'DAT_010', 'HIS_001'])
    expect(wrapper.find('[data-code="DAT_009"] [data-value="false"]').attributes('aria-pressed')).toBe('true')

    await pick(wrapper, 'DAT_009', 'true')
    expect(codes(wrapper)).toEqual(['DAT_009', 'HIS_001'])
  })

  it('HU032 CA-04 "Ninguna" unmarks and disables the other options', async () => {
    const wrapper = await mount()
    const button = (value: string) => wrapper.find(`[data-code="HIS_001"] [data-value="${value}"]`)

    await pick(wrapper, 'HIS_001', 'diabetes')
    await pick(wrapper, 'HIS_001', 'hipertension')
    await pick(wrapper, 'HIS_001', 'ninguna')

    expect(button('ninguna').attributes('aria-pressed')).toBe('true')
    expect(button('diabetes').attributes('aria-pressed')).toBe('false')
    expect(button('diabetes').attributes('disabled')).toBeDefined()

    await pick(wrapper, 'HIS_001', 'ninguna')
    expect(button('diabetes').attributes('disabled')).toBeUndefined()
  })

  it('HU032 reset clears the answers', async () => {
    const wrapper = await mount()
    await pick(wrapper, 'DAT_009', 'false')

    await wrapper.find('[data-test="sim-reset"]').trigger('click')

    expect(codes(wrapper)).toEqual(['DAT_009', 'HIS_001'])
  })

  it('HU013 CA-01 a number out of range shows its message under the control', async () => {
    const wrapper = await mountSuspended(ConditionSimulator, {
      props: { sections, questions: [question('SLP_010', 1, { type: 'numeric_scale', config: { min: 1, max: 10 } })] },
    })
    const input = wrapper.find('[data-code="SLP_010"] [data-test="sim-number"]')

    await input.setValue('11')
    const error = wrapper.find('[data-code="SLP_010"] [data-test="sim-error"]')
    expect(error.text()).toBe('Escribe un número entre 1 y 10.')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe(error.attributes('id'))

    await input.setValue('7')
    expect(wrapper.find('[data-code="SLP_010"] [data-test="sim-error"]').exists()).toBe(false)
  })

  it('HU013 CA-03 a free text longer than its limit shows too_long under the control', async () => {
    const wrapper = await mountSuspended(ConditionSimulator, {
      props: { sections, questions: [question('MEM_012', 1, { type: 'open_text', config: { maxLength: 10 } })] },
    })

    await wrapper.find('[data-code="MEM_012"] [data-test="sim-text"]').setValue('  demasiado largo  ')

    expect(wrapper.find('[data-code="MEM_012"] [data-test="sim-error"]').text()).toBe('Máximo 10 caracteres.')
    expect(wrapper.text()).not.toMatch(/errors\.answer\./)
  })
})
