import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import ConsentPanel from '~/components/assessment/ConsentPanel.vue'

const text = (value: string) => ({ es: value, en: value })
const body = { noDiagnosis: text('No es un diagnóstico.'), dataUse: text('Datos.'), aiProvider: text('IA.'), rights: text('Derechos.') }
let accepted: unknown[]

describe('ConsentPanel', () => {
  beforeEach(async () => {
    clearNuxtData()
    await useNuxtApp().$i18n.setLocale('es')
    accepted = []
    registerEndpoint('/api/consents/current', () => ({ version: '1.1.0', published_at: '2026-11-23T00:00:00Z', body }))
    registerEndpoint('/api/consents/me', () => ({ consents: accepted }))
  })

  it('HU002 CA-01 without the consent in force it is pending and offers to read it', async () => {
    const wrapper = await mountSuspended(ConsentPanel)

    await vi.waitFor(() => expect(wrapper.find('[data-test="consent-status"]').text()).toBe('Pendiente'))
    expect(wrapper.find('[data-test="consent-open"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Aún no has aceptado ninguna versión.')
    expect(wrapper.text()).not.toMatch(/consent\./)
  })

  it('HU002 CA-04 CA-07 an older acceptance is listed, but the new version is still pending', async () => {
    accepted = [{ id: 'c0', version: '1.0.0', accepted_at: '2026-11-01T10:00:00Z', body }]
    const wrapper = await mountSuspended(ConsentPanel)

    await vi.waitFor(() => expect(wrapper.findAll('[data-test="consent-history-item"]')).toHaveLength(1))
    expect(wrapper.find('[data-test="consent-status"]').text()).toBe('Pendiente')
    expect(wrapper.find('[data-test="consent-history-item"]').text()).toContain('1.0.0')
  })

  it('HU002 CA-07 with the version in force accepted it shows it and its history', async () => {
    accepted = [{ id: 'c1', version: '1.1.0', accepted_at: '2026-11-23T10:00:00Z', body }]
    const wrapper = await mountSuspended(ConsentPanel)

    await vi.waitFor(() => expect(wrapper.find('[data-test="consent-status"]').text()).toBe('Aceptado · versión 1.1.0'))
    expect(wrapper.find('[data-test="consent-open"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="consent-view"]').exists()).toBe(true)
  })
})
