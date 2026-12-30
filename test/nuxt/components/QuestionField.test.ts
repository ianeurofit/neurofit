import { beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import QuestionField from '~/components/assessment/QuestionField.vue'
import type { FormQuestion } from '#shared/types/assessment'

const option = (value: string, es: string, isExclusive = false) => ({ value, label: { es }, isExclusive })
const q = (type: FormQuestion['type'], extra: Partial<FormQuestion> = {}): FormQuestion => ({
  id: `id-${type}`, sectionId: 's1', code: `Q_${type.toUpperCase()}`, prompt: { es: `Pregunta ${type}` }, type, config: {},
  required: true, allowsDecline: false, position: 1, dependsOn: null, options: [], ...extra,
})
const mount = (question: FormQuestion, props: Record<string, unknown> = {}) =>
  mountSuspended(QuestionField, { props: { question, value: null, state: null, error: null, ...props } })

describe('QuestionField', () => {
  beforeEach(async () => {
    await useNuxtApp().$i18n.setLocale('es')
  })

  it('T-HU011-02 single_choice: one large button per option, and a click answers it', async () => {
    const wrapper = await mount(q('single_choice', { options: [option('never', 'Nunca'), option('often', 'A menudo')] }))
    const buttons = wrapper.findAll('[data-test="field-option"]')

    expect(buttons.map(button => button.text())).toEqual(['Nunca', 'A menudo'])
    expect(buttons[0]!.classes()).toContain('min-h-11')
    expect(wrapper.find('[role="radiogroup"]').attributes('aria-labelledby')).toBe(wrapper.find('[data-test="field-prompt"]').attributes('id'))
    await buttons[1]!.trigger('click')
    expect(wrapper.emitted('answer')).toEqual([['often']])
  })

  it('T-HU011-02 multiple_choice: toggles, and "Ninguna" replaces the others and disables them', async () => {
    const question = q('multiple_choice', { options: [option('hta', 'Hipertensión'), option('dm', 'Diabetes'), option('ninguna', 'Ninguna', true)] })
    const wrapper = await mount(question, { value: ['hta'] })

    expect(wrapper.find('[role="group"]').exists()).toBe(true)
    await wrapper.find('[data-value="ninguna"]').trigger('click')
    expect(wrapper.emitted('answer')).toEqual([[['ninguna']]])

    const none = await mount(question, { value: ['ninguna'] })
    expect(none.find('[data-value="hta"]').attributes('disabled')).toBeDefined()
    expect(none.find('[data-value="ninguna"]').attributes('aria-pressed')).toBe('true')
  })

  it('T-HU011-02 true_false: Sí and No buttons', async () => {
    const wrapper = await mount(q('true_false'))
    const buttons = wrapper.findAll('[data-test="field-option"]')

    expect(buttons.map(button => button.text())).toEqual(['Sí', 'No'])
    await buttons[1]!.trigger('click')
    expect(wrapper.emitted('answer')).toEqual([[false]])
  })

  it('T-HU011-02 numeric_scale: a slider with its range and value', async () => {
    const wrapper = await mount(q('numeric_scale', { config: { min: 1, max: 10, minLabel: { es: 'Nada' }, maxLabel: { es: 'Mucho' } } }), { value: 7 })

    expect(wrapper.find('[data-test="field-slider"]').exists()).toBe(true)
    expect(wrapper.find('[role="slider"]').attributes('aria-valuenow')).toBe('7')
    expect(wrapper.text()).toContain('Nada')
    expect(wrapper.text()).toContain('Mucho')
  })

  it('T-HU011-02 agreement: five buttons', async () => {
    const wrapper = await mount(q('agreement'))

    expect(wrapper.findAll('[data-test="field-option"]')).toHaveLength(5)
  })

  it('T-HU011-02 numeric_free: a number field with its unit', async () => {
    const wrapper = await mount(q('numeric_free', { config: { unit: 'años', min: 18, max: 120 } }))
    const input = wrapper.find('input[data-test="field-number"]')

    expect(input.attributes('type')).toBe('number')
    expect(input.attributes('aria-labelledby')).toBe(wrapper.find('[data-test="field-prompt"]').attributes('id'))
    expect(wrapper.text()).toContain('años')
    await input.setValue('72')
    expect(wrapper.emitted('answer')?.at(-1)).toEqual([72])
  })

  it('T-HU011-02 open_text: a text area with its limit', async () => {
    const wrapper = await mount(q('open_text', { config: { maxLength: 500 }, required: false }))

    expect(wrapper.find('textarea[data-test="field-text"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('0/500')
    expect(wrapper.text()).toContain('Opcional')
  })

  it('HU011 CA-07 a sensitive question offers "Prefiero no responder", marked when declined', async () => {
    const question = q('single_choice', { allowsDecline: true, options: [option('yes', 'Sí')] })
    const wrapper = await mount(question)

    await wrapper.find('[data-test="field-decline"]').trigger('click')
    expect(wrapper.emitted('decline')).toHaveLength(1)

    const declined = await mount(question, { state: 'declined' })
    expect(declined.find('[data-test="field-decline"]').attributes('aria-pressed')).toBe('true')
    expect((await mount(q('single_choice'))).find('[data-test="field-decline"]').exists()).toBe(false)
  })

  it('HU013 shows the error under the control', async () => {
    const wrapper = await mount(q('numeric_free', { config: { min: 18, max: 120 } }), { value: 5, error: 'out_of_range' })

    expect(wrapper.find('[data-test="field-error"]').text()).toBe('Escribe un número entre 18 y 120.')
    expect(wrapper.text()).not.toMatch(/assessment\.form\.|errors\.answer\./)
  })
})
