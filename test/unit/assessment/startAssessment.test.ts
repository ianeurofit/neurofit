import { describe, expect, it } from 'vitest'
import { buildAssessment, startAssessment } from '../../../shared/utils/assessment'

const test = (status: 'draft' | 'published' | 'archived', version = 1) => ({ id: 't1', status, version })
const input = { patientId: 'p1', evaluatorId: null, mode: 'form' as const }
/** HU002: the patient accepted the version in force. */
const consented = { consents: [{ id: 'c1', version: '1.0.0' }], currentVersion: '1.0.0' }

describe('startAssessment', () => {
  it('T-HU007-06 an archived test cannot be started', () => {
    expect(startAssessment(test('archived'), input, consented)).toEqual({ ok: false, code: 'test_unavailable' })
    expect(startAssessment(test('draft'), input, consented)).toEqual({ ok: false, code: 'test_unavailable' })
  })

  it('T-HU007-07 buildAssessment copies the version of the test', () => {
    expect(buildAssessment(test('published', 3), input, 'c1')).toEqual({
      test_id: 't1', test_version: 3, patient_id: 'p1', evaluator_id: null, mode: 'form', status: 'not_started', consent_id: 'c1',
    })
    expect(startAssessment(test('published', 3), input, consented)).toEqual({ ok: true, assessment: buildAssessment(test('published', 3), input, 'c1') })
  })

  it('T-HU002-03 without a consent of the version in force it answers consent_required', () => {
    expect(startAssessment(test('published'), input, { consents: [], currentVersion: '1.0.0' })).toEqual({ ok: false, code: 'consent_required' })
    expect(startAssessment(test('published'), input, { consents: [{ id: 'old', version: '0.9.0' }], currentVersion: '1.0.0' }))
      .toEqual({ ok: false, code: 'consent_required' })
  })

  it('T-HU002-03 CA-05 an evaluator cannot start it for a patient without consent either', () => {
    const byEvaluator = { ...input, evaluatorId: 'e1' }

    expect(startAssessment(test('published'), byEvaluator, { consents: [], currentVersion: '1.0.0' })).toEqual({ ok: false, code: 'consent_required' })
    expect(startAssessment(test('published'), byEvaluator, consented)).toMatchObject({ ok: true, assessment: { evaluator_id: 'e1', consent_id: 'c1' } })
  })
})
