import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import MyData from '~/components/privacy/MyData.vue'

describe('PrivacyMyData', () => {
  it('offers the download and asks to accept before deleting', async () => {
    await useNuxtApp().$i18n.setLocale('es')
    const wrapper = await mountSuspended(MyData)

    expect(wrapper.find('a[href="/api/me/export"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="delete-confirm"]').exists()).toBe(false)
    await wrapper.find('[data-test="delete-open"]').trigger('click')
    expect(wrapper.find('[data-test="delete-confirm"]').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).not.toMatch(/privacy\./)
  })
})
