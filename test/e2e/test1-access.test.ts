import { describe, expect, inject, it } from 'vitest'
import { signUp, startPatient } from './support/world'

describe('who may see and change what', () => {
  it('T-HU037-03 another patient does not reach the assessment, and an evaluator does not edit the test', async () => {
    const { assessmentId } = await startPatient()
    const other = await signUp('user')
    const evaluator = await signUp('evaluator')

    for (const path of ['', '/results', '/conversation/messages']) {
      expect((await other.api(`/api/assessments/${assessmentId}${path}`)).status, path).toBe(404)
    }
    expect((await other.api(`/api/assessments/${assessmentId}/answers/DAT_001`, { method: 'PUT', body: { value: 70 } })).status).toBe(404)
    expect((await evaluator.api(`/api/admin/tests/${inject('testId')}/publish`, { method: 'POST' })).status).toBe(403)
  })
})
