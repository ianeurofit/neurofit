import { describe, expect, it } from 'vitest'
import { bindContext } from '../../../server/utils/llm/tools'
import { call, saveCall, toolContext } from '../../fixtures/toolContext'

describe('bindContext', () => {
  it('T-HU019-05 replaces any other assessment with the one of the session', () => {
    const { ctx } = toolContext()
    const forged = call('save_answer', { ...saveCall('SLP_001', '5').arguments as object, assessment_id: 'of-another-patient' })

    expect(bindContext(forged, ctx).arguments).toMatchObject({ assessment_id: 'a1', question_code: 'SLP_001' })
  })

  it('T-HU019-05 leaves arguments that are not an object for the schema to reject', () => {
    expect(bindContext(call('save_answer', 'x'), toolContext().ctx).arguments).toBe('x')
  })
})
