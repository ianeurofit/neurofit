import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readBody } from 'h3'
import { mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }))
mockNuxtImport('navigateTo', () => navigate)

const text = (value: string) => ({ es: value, en: `${value} (en)` })
const current = {
  version: '1.0.0',
  published_at: '2026-11-24T00:00:00Z',
  body: { noDiagnosis: text('No es un diagnóstico'), dataUse: text('Datos'), aiProvider: text('IA'), rights: text('Derechos') },
}

let posts: Array<Record<string, unknown>>
let accepted: Array<{ id: string, version: string, accepted_at: string, body: unknown }>

describe('useConsent', () => {
  beforeEach(async () => {
    clearNuxtData()
    // Mocking navigateTo leaves the i18n plugin on its detected locale: the texts are checked in Spanish.
    await useNuxtApp().$i18n.setLocale('es')
    navigate.mockReset()
    posts = []
    accepted = []
    registerEndpoint('/api/consents/current', () => current)
    registerEndpoint('/api/consents/me', () => ({ consents: accepted }))
    registerEndpoint('/api/consents', {
      method: 'POST',
      handler: async (event) => {
        const body = await readBody(event)
        posts.push(body)
        accepted.push({ id: 'c1', version: body.version, accepted_at: '2026-11-24T10:00:00Z', body: current.body })
        return { id: 'c1', version: body.version, accepted_at: '2026-11-24T10:00:00Z' }
      },
    })
  })

  it('T-HU002-04 accept(assessmentId) posts the version in force and the assessment id', async () => {
    const consent = useConsent()
    await vi.waitFor(() => expect(consent.current.value?.version).toBe('1.0.0'))
    expect(consent.isValid.value).toBe(false)

    const result = await consent.accept('72000000-0000-0000-0000-000000000001')

    expect(result).toEqual({ ok: true })
    expect(posts).toEqual([{ version: '1.0.0', assessmentId: '72000000-0000-0000-0000-000000000001' }])
    await vi.waitFor(() => expect(consent.isValid.value).toBe(true))
    expect(consent.accepted.value.map(item => item.version)).toEqual(['1.0.0'])
  })

  it('T-HU002-04 accept() without an assessment only sends the version', async () => {
    const consent = useConsent()
    await vi.waitFor(() => expect(consent.current.value).not.toBeNull())

    await consent.accept()

    expect(posts).toEqual([{ version: '1.0.0' }])
  })

  it('T-HU002-05 reject() sends nothing and goes back to the patient panel', async () => {
    const fetchSpy = vi.spyOn(globalThis, '$fetch')
    const consent = useConsent()
    await vi.waitFor(() => expect(consent.current.value).not.toBeNull())
    fetchSpy.mockClear()

    await consent.reject()

    expect(fetchSpy).not.toHaveBeenCalled()
    expect(posts).toEqual([])
    // The panel of the patient, in the active language (`/dashboard/usuario` or `/en/dashboard/usuario`).
    expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/^(\/en)?\/dashboard\/usuario$/))
    fetchSpy.mockRestore()
  })

  it('RF-03 a refused acceptance returns its code', async () => {
    registerEndpoint('/api/consents', {
      method: 'POST',
      handler: () => {
        throw createError({ statusCode: 422, data: { code: 'not_current_version' } })
      },
    })
    const consent = useConsent()
    await vi.waitFor(() => expect(consent.current.value).not.toBeNull())

    expect(await consent.accept()).toEqual({ ok: false, code: 'not_current_version' })
  })
})
