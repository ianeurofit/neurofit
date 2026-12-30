import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { sleepFactor, templates } from '../../fixtures/planTemplates'
import PlanTimeline from '~/components/results/PlanTimeline.vue'
import { buildPlan } from '#shared/utils/plan'

const ID = 'a0000000-0000-0000-0000-000000000023'
const view = {
  plan: buildPlan([sleepFactor], templates, 'orange'),
  audience: 'patient',
  canEdit: false,
  reminders: [{ id: 'r1', dueAt: '2027-01-29T12:00:00Z', enabled: true }],
}

describe('ResultsPlanTimeline', () => {
  beforeEach(async () => {
    clearNuxtData()
    await useNuxtApp().$i18n.setLocale('es')
  })

  it('shows the goals by horizon, the referral, the reminders and the download', async () => {
    registerEndpoint(`/api/assessments/${ID}/plan`, () => view)
    const wrapper = await mountSuspended(PlanTimeline, { props: { assessmentId: ID } })
    await vi.waitFor(() => expect(wrapper.text()).toContain('sleep 90'))

    const text = wrapper.text()
    expect(text).toContain('A 30 días')
    expect(text).toContain('valoración con un profesional')
    expect(wrapper.find('[role="switch"]').exists()).toBe(true)
    expect(wrapper.find('a[href*="plan.pdf?lang=es"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="edit-sleep-30"]').exists()).toBe(false)
    expect(text).not.toMatch(/results\.plan\./)
  })

  it('lets the evaluator adjust a goal', async () => {
    registerEndpoint(`/api/assessments/${ID}/plan`, () => ({ ...view, audience: 'evaluator', canEdit: true, reminders: [] }))
    const wrapper = await mountSuspended(PlanTimeline, { props: { assessmentId: ID } })
    await vi.waitFor(() => expect(wrapper.find('[data-test="edit-sleep-30"]').exists()).toBe(true))
    await wrapper.find('[data-test="edit-sleep-30"]').trigger('click')

    expect(wrapper.find('textarea').element.value).toBe('Plantilla: sleep 30')
  })

  it('says so when there is nothing to plan', async () => {
    registerEndpoint(`/api/assessments/${ID}/plan`, () => ({ ...view, plan: { referral: 'none', goals: [] }, reminders: [] }))
    const wrapper = await mountSuspended(PlanTimeline, { props: { assessmentId: ID } })

    await vi.waitFor(() => expect(wrapper.find('[data-test="empty"]').exists()).toBe(true))
  })
})
