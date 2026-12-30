import { describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import HintEditor from '~/components/admin/tests/HintEditor.vue'
import type { HintFormState } from '#shared/utils/hints'

const option = (value: string, es: string) => ({ value, label: { es }, score: null, isExclusive: false })
const F5 = [option('never', 'Nunca'), option('rarely', 'Rara vez'), option('sometimes', 'A veces'), option('often', 'A menudo'), option('always', 'Siempre')]

async function mount(props: Record<string, unknown> = {}, hint: Partial<HintFormState> = {}) {
  const state = reactive<HintFormState>({ es: '', en: '', examples: [], sensitive: false, ...hint })
  const wrapper = await mountSuspended(HintEditor, {
    props: { hint: state, code: 'MEM_001', type: 'single_choice', options: F5, status: 'draft', canApprove: true, ...props },
  })
  return { wrapper, state }
}

describe('HintEditor', () => {
  it('HU033 shows the es and en tabs, the status and translated texts only', async () => {
    const { wrapper } = await mount()

    expect(wrapper.findAll('[role="tab"]')).toHaveLength(2)
    expect(wrapper.find('[name="hintEs"]').exists()).toBe(true)
    expect(wrapper.find('[name="hintEn"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="hint-status"]').text()).not.toBe('')
    expect(wrapper.text()).not.toMatch(/(tests\.hints|errors\.hint)\.[a-z]/)
  })

  it('HU033 RF-02 a scale question lists what is missing; examples are added per language', async () => {
    const { wrapper, state } = await mount({}, { es: 'Averigua.', en: 'Find out.' })

    expect(wrapper.findAll('[data-test="hint-issue"]')).toHaveLength(2)
    expect(wrapper.find('[data-test="hint-approve"]').attributes('disabled')).toBeDefined()

    for (const locale of ['es', 'en'] as const) {
      await wrapper.find(`[data-test="hint-add-example-${locale}"]`).trigger('click')
      await wrapper.find(`[data-test="hint-add-example-${locale}"]`).trigger('click')
    }
    expect(state.examples.filter(example => example.locale === 'es')).toHaveLength(2)
    expect(wrapper.findAll('[data-test="hint-example"]')).toHaveLength(4)

    state.examples.forEach((example, index) => Object.assign(example, { text: `frase ${index}`, value: 'never' }))
    await nextTick()
    expect(wrapper.findAll('[data-test="hint-issue"]')).toHaveLength(0)
    expect(wrapper.find('[data-test="hint-approve"]').attributes('disabled')).toBeUndefined()

    await wrapper.findAll('[data-test="hint-remove-example"]')[0]!.trigger('click')
    expect(state.examples).toHaveLength(3)
  })

  it('HU033 RF-03 a sensitive code asks for the sensitive mark', async () => {
    const { wrapper, state } = await mount({ code: 'SUB_003', type: 'true_false', options: [] }, { es: 'a', en: 'b' })

    expect(wrapper.find('[data-test="hint-sensitive-required"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-test="hint-issue"]')).toHaveLength(1)

    state.sensitive = true
    await nextTick()
    expect(wrapper.findAll('[data-test="hint-issue"]')).toHaveLength(0)
  })

  it('HU033 CA-04 approve emits when the hint is complete; not for an approved or unsaved hint', async () => {
    const yesNo = { code: 'DAT_009', type: 'true_false', options: [] }
    const { wrapper } = await mount(yesNo, { es: 'a', en: 'b' })

    await wrapper.find('[data-test="hint-approve"]').trigger('click')
    expect(wrapper.emitted('approve')).toHaveLength(1)

    const approved = await mount({ ...yesNo, status: 'approved' }, { es: 'a', en: 'b' })
    expect(approved.wrapper.find('[data-test="hint-approve"]').exists()).toBe(false)

    const unsaved = await mount({ ...yesNo, canApprove: false }, { es: 'a', en: 'b' })
    expect(unsaved.wrapper.find('[data-test="hint-approve"]').attributes('disabled')).toBeDefined()
  })

  it('T-HU017-08 a yes/no question takes phrases for yes, no and doubt', async () => {
    const { wrapper, state } = await mount({ code: 'DAT_009', type: 'true_false', options: [] }, { es: 'a', en: 'b' })

    for (const locale of ['es', 'en'] as const) await wrapper.find(`[data-test="hint-add-example-${locale}"]`).trigger('click')
    expect(state.examples.map(example => [example.locale, example.value])).toEqual([['es', 'yes'], ['en', 'yes']])

    state.examples.forEach(example => Object.assign(example, { text: 'me operaron', value: 'unclear' }))
    await nextTick()
    expect(wrapper.findAll('[data-test="hint-issue"]')).toHaveLength(0)

    await wrapper.findAll('[data-test="hint-remove-example"]')[0]!.trigger('click')
    expect(state.examples).toHaveLength(1)
  })
})
