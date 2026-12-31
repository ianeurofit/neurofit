import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import ChatPanel from '~/components/assessment/ChatPanel.vue'

const ID = 'a0000000-0000-0000-0000-000000000015'

registerEndpoint(`/api/assessments/${ID}/conversation/messages`, () => ({
  messages: [{ role: 'user', content: 'Duermo poco' }, { role: 'assistant', content: '¿Desde cuándo?' }],
  status: 'in_progress', percent: 10, crisis: 'self_harm', awaitingConfirmation: true, available: true,
}))

describe('AssessmentChatPanel', () => {
  it('T-HU015-06 shows the messages in a log with a status region and no question numbers', async () => {
    await useNuxtApp().$i18n.setLocale('es')
    const wrapper = await mountSuspended(ChatPanel, { props: { assessmentId: ID } })
    await flushPromises()

    expect(wrapper.find('[role="log"]').text()).toContain('¿Desde cuándo?')
    expect(wrapper.findAll('[data-test="chat-message"]')).toHaveLength(2)
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    // HU019: the lines stay fixed; HU018: the summary asks to be confirmed.
    expect(wrapper.text()).toContain('106')
    expect(wrapper.find('[data-test="confirm-summary"]').exists()).toBe(true)
    expect(wrapper.text()).not.toMatch(/pregunta \d|assessment\./i)
  })
})
