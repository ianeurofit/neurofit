import { beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ResultLevel from '~/components/results/ResultLevel.vue'

describe('ResultLevel', () => {
  beforeEach(async () => {
    await useNuxtApp().$i18n.setLocale('es')
  })

  it('T-HU020-02 shows an icon and a text, not only the color', async () => {
    const wrapper = await mountSuspended(ResultLevel, { props: { level: 'orange' } })

    expect(wrapper.text()).toContain('Valoración recomendada')
    expect(wrapper.find('[data-test="level-icon"]').exists()).toBe(true)
  })
})
