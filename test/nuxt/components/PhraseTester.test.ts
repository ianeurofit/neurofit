import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import PhraseTester from '~/components/admin/PhraseTester.vue'

const frequency = ['never', 'rarely', 'sometimes', 'often', 'always'].map((value, i) => ({ value, label: { es: ['Nunca', 'Rara vez', 'A veces', 'A menudo', 'Siempre'][i]! }, score: null, isExclusive: false }))

registerEndpoint('/api/admin/nl-mapping/questions', () => ({
  questions: [{ id: 'q1', test: 'TEST_1', version: 1, draft: false, code: 'SLP_003', prompt: { es: '¿Te despiertas con frecuencia?' }, type: 'single_choice', options: frequency, examples: [] }],
}))

describe('AdminPhraseTester', () => {
  it('shows what a phrase would be understood as, without saving', async () => {
    await useNuxtApp().$i18n.setLocale('es')
    const wrapper = await mountSuspended(PhraseTester)
    await flushPromises()

    await wrapper.find('[data-test="phrase"]').setValue('casi siempre')

    expect(wrapper.find('[data-test="understood"]').text()).toContain('A menudo')
    expect(wrapper.text()).not.toMatch(/ai\./)
  })
})
