import { describe, expect, it } from 'vitest'
import { findingText } from '../../../shared/utils/findings'

describe('findingText', () => {
  it('T-HU020-06 gives the patient and the evaluator different texts', () => {
    const finding = { domain: 'MEM', level: 'orange' as const, score: 60, evidence: [] }

    expect(findingText(finding, 'patient')).toBe('results.findings.patient.orange')
    expect(findingText(finding, 'evaluator')).toBe('results.findings.evaluator.orange')
  })
})
