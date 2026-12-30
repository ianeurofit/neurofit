import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { newFunctionalLoss, rapidDecline } from '../../fixtures/alertRules'
import FindingsList from '~/components/results/FindingsList.vue'

const alerts = [
  { code: rapidDecline.code, level: rapidDecline.level, message: rapidDecline.message, patientName: 'Carlos Gómez' },
  { code: 'LOW', level: 'yellow' as const, message: { es: 'Aviso leve.' } },
]

describe('FindingsList', () => {
  it('HU036 CA-03 lists each alert with its level and its message in the current language', async () => {
    const wrapper = await mountSuspended(FindingsList, { props: { alerts } })

    const items = wrapper.findAll('[data-test="alert-item"]')
    expect(items).toHaveLength(2)
    expect(items[0]!.text()).toContain(rapidDecline.message.es)
    expect(items[0]!.text()).toContain('Naranja')
    expect(items[0]!.text()).toContain('Carlos Gómez')
    expect(items[0]!.attributes('data-level')).toBe('orange')
    expect(items[1]!.text()).toContain('Amarilla')
  })

  it('HU036 CA-03 shows the disclaimer with the alerts', async () => {
    const wrapper = await mountSuspended(FindingsList, { props: { alerts: [{ code: newFunctionalLoss.code, level: 'orange', message: newFunctionalLoss.message }] } })

    expect(wrapper.find('[data-test="results-disclaimer"]').text())
      .toBe('Este resultado corresponde a una medición automatizada y no constituye un diagnóstico médico ni neuropsicológico.')
  })

  it('HU036 shows a loading state', async () => {
    const wrapper = await mountSuspended(FindingsList, { props: { alerts: [], pending: true } })

    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-test="alert-item"]')).toHaveLength(0)
  })

  it('HU036 shows an empty state without alerts', async () => {
    const wrapper = await mountSuspended(FindingsList, { props: { alerts: [] } })

    expect(wrapper.text()).toContain('No hay alertas activas.')
  })

  it('HU036 shows an error with a retry button that emits retry', async () => {
    const wrapper = await mountSuspended(FindingsList, { props: { alerts: [], error: true } })

    expect(wrapper.text()).toContain('No pudimos cargar las alertas.')
    const retry = wrapper.findAll('button').find(button => button.text() === 'Reintentar')
    await retry!.trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('HU036 renders no raw translation key', async () => {
    const wrapper = await mountSuspended(FindingsList, { props: { alerts } })

    expect(wrapper.text()).not.toMatch(/alerts\.|results\./)
  })
})
