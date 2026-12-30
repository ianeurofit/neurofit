import { describe, expect, it } from 'vitest'
import { assertWritable } from '../../../server/utils/answers'

function codeOf(run: () => void) {
  try {
    run()
    return null
  }
  catch (error) {
    const { statusCode, data } = error as { statusCode: number, data?: { code?: string } }
    return { statusCode, code: data?.code }
  }
}

const assessment = (status: 'not_started' | 'in_progress' | 'completed' | 'abandoned', test_version = 2) => ({ status, test_id: 't-v2', test_version })

describe('assertWritable', () => {
  it('T-HU013-08 a completed assessment is closed; a question of another version is rejected', () => {
    expect(codeOf(() => assertWritable(assessment('completed'), { test_id: 't-v2', test_version: 2 })))
      .toEqual({ statusCode: 409, code: 'assessment_closed' })
    expect(codeOf(() => assertWritable(assessment('in_progress'), { test_id: 't-v1', test_version: 1 })))
      .toEqual({ statusCode: 422, code: 'question_not_in_version' })
  })

  it('RF-06 a question of the same version of an open assessment can be answered', () => {
    expect(codeOf(() => assertWritable(assessment('in_progress'), { test_id: 't-v2', test_version: 2 }))).toBeNull()
    expect(codeOf(() => assertWritable(assessment('not_started'), { test_id: 't-v2', test_version: 2 }))).toBeNull()
  })

  it('RF-06 the same version number of another test is still another test', () => {
    expect(codeOf(() => assertWritable(assessment('in_progress'), { test_id: 'other', test_version: 2 })))
      .toEqual({ statusCode: 422, code: 'question_not_in_version' })
  })
})
