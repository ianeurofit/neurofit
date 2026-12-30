import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import roles from '~/middleware/roles.global'

const { navigate, fetchProfile, user } = vi.hoisted(() => ({
  navigate: vi.fn((to: string) => to),
  fetchProfile: vi.fn(),
  user: { value: { sub: 'u1' } as { sub: string } | null },
}))
mockNuxtImport('navigateTo', () => navigate)
mockNuxtImport('useSupabaseUser', () => () => user)
mockNuxtImport('useProfile', () => () => ({ fetchProfile, signOut: vi.fn() }))

const visit = (name: string) => roles({ name, fullPath: `/${name}` } as never, {} as never)

describe('roles middleware', () => {
  beforeEach(() => vi.clearAllMocks())

  // A session whose account or profile is gone must not bounce between /login and /dashboard.
  it.each([
    ['without a profile', null],
    ['with an inactive profile', { role: 'user', is_active: false }],
  ])('leaves a session %s on the login page', async (_, profile) => {
    fetchProfile.mockResolvedValue(profile)

    await visit('login___es')

    expect(navigate).not.toHaveBeenCalled()
  })

  it('still sends an active user from the login page to their panel', async () => {
    fetchProfile.mockResolvedValue({ role: 'user', is_active: true })

    await visit('login___es')

    expect(navigate).toHaveBeenCalledWith(expect.stringContaining('/dashboard/'))
  })
})
