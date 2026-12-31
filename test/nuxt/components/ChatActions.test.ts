import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatActions from '~/components/assessment/ChatActions.vue'

describe('AssessmentChatActions', () => {
  it('T-HU015-05 switching to the form and changing the topic are always there', async () => {
    const wrapper = await mountSuspended(ChatActions)

    await wrapper.find('[data-test="switch-to-form"]').trigger('click')
    await wrapper.find('[data-test="change-topic"]').trigger('click')

    expect(wrapper.emitted('switch-to-form')).toHaveLength(1)
    expect(wrapper.emitted('change-topic')).toHaveLength(1)
  })
})
