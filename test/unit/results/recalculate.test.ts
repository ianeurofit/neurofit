import { describe, expect, it, vi } from 'vitest'
import { recalculateResult } from '../../../server/utils/results'
import type { ResultDeps } from '../../../server/utils/results'
import { TEST_1_CODE } from '../../../shared/utils/test1'
import { profileQuestions, profiles, scoringModel } from '../../fixtures/profiles'

const priority = profiles.find(profile => profile.id === 'perfil_05')!

function deps(previous: { model_version: string } | null) {
  return {
    loadAssessment: vi.fn(async () => ({ status: 'completed', testCode: TEST_1_CODE, testId: 't1' })),
    latest: vi.fn(async () => previous),
    loadInputs: vi.fn(async () => ({ questions: profileQuestions, answers: priority.answers, rules: [] })),
    insert: vi.fn(async () => {}),
    scheduleReminders: vi.fn(async () => {}),
  } satisfies ResultDeps
}

describe('results recalculation', () => {
  it('T-HU010-05 adds a result with the new version and leaves the previous one', async () => {
    const previous = { model_version: scoringModel.version }
    const source = deps(previous)

    expect(await recalculateResult(source, 'a1', { ...scoringModel, version: '9.0.0' })).toEqual({ created: true })
    expect(source.insert).toHaveBeenCalledWith('a1', expect.objectContaining({ model_version: '9.0.0' }))
    expect(previous).toEqual({ model_version: scoringModel.version })
  })

  it('refuses an assessment that has no result yet', async () => {
    await expect(recalculateResult(deps(null), 'a1', scoringModel)).rejects.toMatchObject({ statusCode: 404 })
  })
})
