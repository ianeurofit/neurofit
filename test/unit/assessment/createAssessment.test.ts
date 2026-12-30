import { describe, expect, it, vi } from 'vitest'
import { createAssessment } from '../../../server/utils/assessments'
import type { CreateAssessmentDeps } from '../../../server/utils/assessments'

const TEST_ID = '70000000-0000-0000-0000-000000000001'
const P1 = 'c0000000-0000-0000-0000-000000000001'
const published = { id: TEST_ID, status: 'published' as const, version: 2 }

function deps(extra: Partial<CreateAssessmentDeps> = {}) {
  const insert = vi.fn(async () => 'new-id')
  const value: CreateAssessmentDeps = {
    loadTest: async () => published,
    currentConsentVersion: async () => '1.0.0',
    loadConsents: async () => [{ id: 'c1', version: '1.0.0' }],
    findOpen: async () => null,
    isAssigned: async () => true,
    insert,
    ...extra,
  }
  return { deps: value, insert }
}

async function failure(run: Promise<unknown>) {
  try {
    await run
    return null
  }
  catch (error) {
    const { statusCode, data } = error as { statusCode: number, data?: { code?: string } }
    return { statusCode, code: data?.code }
  }
}

describe('createAssessment (POST /api/assessments)', () => {
  it('HU011 a patient with consent starts the published test, in progress and linked to the consent', async () => {
    const { deps: d, insert } = deps()

    expect(await createAssessment(d, { testId: TEST_ID, userId: 'p1', role: 'user' })).toEqual({ id: 'new-id', created: true })
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      test_id: TEST_ID, test_version: 2, patient_id: 'p1', evaluator_id: null, mode: 'form', status: 'in_progress', consent_id: 'c1',
    }))
  })

  it('HU011 CA-04 an open assessment of the same test is resumed instead of creating another', async () => {
    const { deps: d, insert } = deps({ findOpen: async () => 'open-id' })

    expect(await createAssessment(d, { testId: TEST_ID, userId: 'p1', role: 'user' })).toEqual({ id: 'open-id', created: false })
    expect(insert).not.toHaveBeenCalled()
  })

  it('HU002 RF-02 without a consent in force it answers 409 consent_required', async () => {
    const { deps: d, insert } = deps({ loadConsents: async () => [{ id: 'old', version: '0.9.0' }] })

    expect(await failure(createAssessment(d, { testId: TEST_ID, userId: 'p1', role: 'user' }))).toEqual({ statusCode: 409, code: 'consent_required' })
    expect(insert).not.toHaveBeenCalled()
  })

  it('HU007 a test that is not published cannot be started', async () => {
    const { deps: d } = deps({ loadTest: async () => ({ ...published, status: 'archived' }) })
    expect(await failure(createAssessment(d, { testId: TEST_ID, userId: 'p1', role: 'user' }))).toEqual({ statusCode: 422, code: 'test_unavailable' })

    const missing = deps({ loadTest: async () => null })
    expect(await failure(createAssessment(missing.deps, { testId: TEST_ID, userId: 'p1', role: 'user' }))).toEqual({ statusCode: 422, code: 'test_unavailable' })
  })

  it('HU002 CA-05 an evaluator starts it for an assigned patient only, and only with that patient\'s consent', async () => {
    const { deps: d, insert } = deps()
    await createAssessment(d, { testId: TEST_ID, userId: 'e1', role: 'evaluator', patientId: P1 })
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ patient_id: P1, evaluator_id: 'e1', mode: 'form' }))

    expect(await failure(createAssessment(deps({ isAssigned: async () => false }).deps, { testId: TEST_ID, userId: 'e1', role: 'evaluator', patientId: 'c0000000-0000-0000-0000-000000000009' })))
      .toEqual({ statusCode: 403, code: 'patient_not_assigned' })
    expect(await failure(createAssessment(d, { testId: TEST_ID, userId: 'e1', role: 'evaluator' }))).toEqual({ statusCode: 422, code: 'patient_required' })
    expect(await failure(createAssessment(deps({ loadConsents: async () => [] }).deps, { testId: TEST_ID, userId: 'e1', role: 'evaluator', patientId: P1 })))
      .toEqual({ statusCode: 409, code: 'consent_required' })
  })

  it('HU011 a test id that is not a uuid is rejected', async () => {
    const { deps: d } = deps()
    expect(await failure(createAssessment(d, { testId: '', userId: 'p1', role: 'user' }))).toEqual({ statusCode: 422, code: 'test_unavailable' })
  })
})
