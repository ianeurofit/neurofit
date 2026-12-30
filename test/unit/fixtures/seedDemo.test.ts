import { describe, expect, it, vi } from 'vitest'
import { seedDemo } from '../../../scripts/seed-demo'
import type { DemoClient } from '../../../scripts/seed-demo'
import { profileQuestions, profiles } from '../../fixtures/profiles'

function fakeClient(existing: string[] = []) {
  return {
    loadTest: vi.fn(async () => ({
      testId: 't1',
      consentVersion: '1.1.0',
      questions: new Map(profileQuestions.map(question => [question.code, `q-${question.code}`])),
    })),
    findPatient: vi.fn(async (email: string) => (existing.includes(email) ? 'old' : null)),
    createPatient: vi.fn(async (email: string) => `id-${email}`),
    createAssessment: vi.fn(async () => 'a1'),
    saveAnswers: vi.fn(async () => {}),
    completeAssessment: vi.fn(async () => {}),
  } satisfies DemoClient
}

describe('seedDemo', () => {
  it('loads one patient, assessment and set of answers per profile', async () => {
    const client = fakeClient()
    const result = await seedDemo(client)

    expect(result).toEqual({ created: profiles.length, skipped: 0 })
    expect(client.saveAnswers).toHaveBeenCalledTimes(profiles.length)
    expect(client.saveAnswers).toHaveBeenCalledWith('a1', expect.arrayContaining([
      expect.objectContaining({ question_id: 'q-MEM_001', state: 'answered', source: 'form', value: { v: expect.any(String) } }),
    ]))
  })

  it('leaves the incomplete profile in progress', async () => {
    const client = fakeClient()
    await seedDemo(client)

    const incomplete = profiles.filter(profile => profile.expected.overall === null).length
    expect(client.completeAssessment).toHaveBeenCalledTimes(profiles.length - incomplete)
  })

  it('does not load a profile twice', async () => {
    const client = fakeClient([`${profiles[0]!.id}@demo.neurofit.test`])

    expect(await seedDemo(client)).toEqual({ created: profiles.length - 1, skipped: 1 })
  })
})
