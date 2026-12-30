import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import ConsentGate from '~/components/assessment/ConsentGate.vue'

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }))
mockNuxtImport('navigateTo', () => navigate)

const text = (es: string, en: string) => ({ es, en })
const current = {
  version: '1.0.0',
  published_at: '2026-11-24T00:00:00Z',
  body: {
    noDiagnosis: text('El resultado no es un diagnóstico médico.', 'The result is not a medical diagnosis.'),
    dataUse: text('Recogemos tus respuestas.', 'We collect your answers.'),
    aiProvider: text('Usamos un proveedor de IA.', 'We use an AI provider.'),
    rights: text('Puedes descargar y eliminar tus datos.', 'You can download and delete your data.'),
  },
}
let posts: number

const button = (label: string) => [...document.querySelectorAll('button')].find(item => item.textContent?.trim() === label) as HTMLButtonElement | undefined

describe('ConsentGate', () => {
  beforeEach(async () => {
    clearNuxtData()
    // Mocking navigateTo leaves the i18n plugin on its detected locale: the texts are checked in Spanish.
    await useNuxtApp().$i18n.setLocale('es')
    navigate.mockReset()
    posts = 0
    document.body.innerHTML = ''
    registerEndpoint('/api/consents/current', () => current)
    registerEndpoint('/api/consents/me', () => ({ consents: [] }))
    registerEndpoint('/api/consents', { method: 'POST', handler: () => (posts++, { id: 'c1', version: '1.0.0', accepted_at: '' }) })
  })

  it('HU002 CA-01 CA-06 shows the four sections of the text in force and cannot be accepted until it is read', async () => {
    await mountSuspended(ConsentGate, { props: { open: true } })

    await vi.waitFor(() => expect(document.body.textContent).toContain('El resultado no es un diagnóstico médico.'))
    expect(document.body.textContent).toContain('Recogemos tus respuestas.')
    expect(document.body.textContent).toContain('Usamos un proveedor de IA.')
    expect(document.body.textContent).toContain('Puedes descargar y eliminar tus datos.')
    expect(document.body.textContent).toContain('1.0.0')
    expect(button('Aceptar')?.disabled).toBe(true)
    expect(document.body.textContent).not.toMatch(/consent\./)
  })

  it('HU002 CA-02 accepting sends the consent and emits accepted', async () => {
    const wrapper = await mountSuspended(ConsentGate, { props: { open: true, assessmentId: '72000000-0000-0000-0000-000000000001' } })
    await vi.waitFor(() => expect(document.querySelector('[data-test="consent-read"]')).not.toBeNull())

    ;(document.querySelector('[data-test="consent-read"]') as HTMLButtonElement).click()
    await vi.waitFor(() => expect(button('Aceptar')?.disabled).toBe(false))
    button('Aceptar')!.click()

    await vi.waitFor(() => expect(wrapper.emitted('accepted')).toHaveLength(1))
    expect(posts).toBe(1)
  })

  it('HU002 CA-03 rejecting sends nothing, emits rejected and goes back to the panel', async () => {
    const wrapper = await mountSuspended(ConsentGate, { props: { open: true } })
    await vi.waitFor(() => expect(button('Rechazar')).toBeDefined())

    button('Rechazar')!.click()

    await vi.waitFor(() => expect(wrapper.emitted('rejected')).toHaveLength(1))
    expect(posts).toBe(0)
    // The panel of the patient, in the active language (`/dashboard/usuario` or `/en/dashboard/usuario`).
    expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/^(\/en)?\/dashboard\/usuario$/))
  })

  it('HU002 shows an error with retry when the text cannot be loaded', async () => {
    registerEndpoint('/api/consents/current', () => {
      throw createError({ statusCode: 500 })
    })
    await mountSuspended(ConsentGate, { props: { open: true } })

    await vi.waitFor(() => expect(document.body.textContent).toContain('No pudimos cargar el consentimiento.'))
    expect(button('Reintentar')).toBeDefined()
  })

  it('HU002 shows that there is no consent in force yet', async () => {
    registerEndpoint('/api/consents/current', () => {
      throw createError({ statusCode: 404, data: { code: 'no_consent_version' } })
    })
    await mountSuspended(ConsentGate, { props: { open: true } })

    await vi.waitFor(() => expect(document.body.textContent).toContain('Todavía no hay un consentimiento publicado.'))
  })
})
