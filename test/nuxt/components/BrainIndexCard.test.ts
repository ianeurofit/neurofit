import { beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import BrainIndexCard from '~/components/results/BrainIndexCard.vue'
import type { BrainIndex } from '#shared/utils/brainIndex'

const result: BrainIndex = {
  overall: 42.4,
  level: 'orange',
  areas: { MEM: { score: 61, level: 'orange' } },
  subindices: { cognitive: 50, brain_health: 30, functional: 10 },
  completeness: 0.95,
  preliminary: true,
  modelVersion: '0.0.0-simulacion',
}

const mount = (value: BrainIndex | null, props: Record<string, unknown> = {}) =>
  mountSuspended(BrainIndexCard, { props: { result: value, ...props } })

describe('BrainIndexCard', () => {
  beforeEach(async () => {
    await useNuxtApp().$i18n.setLocale('es')
  })

  it('shows the index with its subindices, areas and the preliminary label', async () => {
    const wrapper = await mount(result)

    expect(wrapper.find('[data-test="overall"]').text()).toContain('42')
    expect(wrapper.find('[data-test="overall"]').text()).toContain('Naranja')
    expect(wrapper.findAll('[data-test="subindex"]')).toHaveLength(3)
    expect(wrapper.find('[data-test="area"]').text()).toContain('Memoria')
    expect(wrapper.text()).toContain('Preliminar / línea base')
  })

  it('T-HU022-02 does not render the number without its subindices', async () => {
    const wrapper = await mount({ ...result, subindices: { cognitive: null, brain_health: null, functional: null } })

    expect(wrapper.find('[data-test="overall"]').exists()).toBe(false)
  })

  it('shows the completeness instead of the number when there is no overall', async () => {
    const wrapper = await mount({ ...result, overall: null, level: null, completeness: 0.6 })

    expect(wrapper.find('[data-test="overall"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="incomplete"]').text()).toContain('60')
  })

  it('has empty and error states', async () => {
    expect((await mount(null)).find('[data-test="empty"]').exists()).toBe(true)
    expect((await mount(null, { error: true })).text()).toContain('No pudimos cargar el índice')
  })
})
