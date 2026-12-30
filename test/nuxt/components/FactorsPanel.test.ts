import { beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import FactorsPanel from '~/components/results/FactorsPanel.vue'
import type { RiskFactors } from '#shared/utils/factors'

const result: RiskFactors = {
  cognitive_signals: [{ area: 'MEM', score: 61, level: 'orange' }],
  future_risk: {
    modifiable: [{ code: 'sleep', level: 'high', evidence: ['SLP_002'] }],
    non_modifiable: [{ code: 'family_history', level: 'high', evidence: ['GEN_001'] }],
    protective: [],
    informative: [{ code: 'NUT_013', value: 160 }],
  },
}

const mount = (props: Record<string, unknown> = {}) => mountSuspended(FactorsPanel, { props: { result, ...props } })

describe('FactorsPanel', () => {
  beforeEach(async () => {
    await useNuxtApp().$i18n.setLocale('es')
  })

  it('HU021 CA-03 shows current signals and future risk in separate blocks', async () => {
    const wrapper = await mount()

    expect(wrapper.find('[data-test="signals"]').text()).toContain('Memoria')
    expect(wrapper.find('[data-test="signals"]').text()).not.toContain('Sueño')
    expect(wrapper.find('[data-test="future-risk"]').text()).toContain('Sueño')
    expect(wrapper.find('[data-test="future-risk"]').text()).toContain('Antecedentes familiares')
  })

  it('HU021 CA-02 shows the supporting questions only when asked to', async () => {
    expect((await mount()).text()).not.toContain('SLP_002')
    expect((await mount({ showEvidence: true })).text()).toContain('SLP_002')
  })

  it('HU021 CA-04 shows readings as information, not as a diagnosis', async () => {
    expect((await mount()).find('[data-test="informative"]').text()).toContain('no son un diagnóstico')
  })

  it('has an empty state', async () => {
    expect((await mount({ result: null })).find('[data-test="empty"]').exists()).toBe(true)
  })
})
