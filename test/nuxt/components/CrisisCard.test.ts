import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import CrisisCard from '~/components/assessment/CrisisCard.vue'

describe('AssessmentCrisisCard', () => {
  it('shows the lines as links the person taps, without dialling anything', async () => {
    await useNuxtApp().$i18n.setLocale('es')
    const wrapper = await mountSuspended(CrisisCard, { props: { reason: 'self_harm' } })

    expect(wrapper.findAll('a[href^="tel:"]').map(link => link.attributes('href'))).toEqual(['tel:123', 'tel:106', 'tel:6044444448', 'tel:6045407180'])
    expect(wrapper.text()).not.toMatch(/safety\./)
  })

  it('says to call 123 without waiting on an acute symptom', async () => {
    await useNuxtApp().$i18n.setLocale('es')
    const wrapper = await mountSuspended(CrisisCard, { props: { reason: 'acute_neuro' } })

    expect(wrapper.text()).toContain('llama al 123 sin esperar a terminar')
  })
})
