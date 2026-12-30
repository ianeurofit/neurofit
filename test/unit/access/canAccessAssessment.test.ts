import { describe, expect, it } from 'vitest'
import { canAccessAssessment } from '../../../shared/utils/access'

const assessment = { patient_id: 'p1' }
const assignments = [{ evaluator_id: 'e1', patient_id: 'p1' }, { evaluator_id: 'e2', patient_id: 'p2' }]

describe('canAccessAssessment', () => {
  it('T-HU012-02 an evaluator with and without the assignment → true, false', () => {
    expect(canAccessAssessment({ id: 'e1', role: 'evaluator' }, assessment, assignments)).toBe(true)
    expect(canAccessAssessment({ id: 'e2', role: 'evaluator' }, assessment, assignments)).toBe(false)
  })

  it('RF-02 the patient only their own; the superuser every one', () => {
    expect(canAccessAssessment({ id: 'p1', role: 'user' }, assessment, [])).toBe(true)
    expect(canAccessAssessment({ id: 'p2', role: 'user' }, assessment, assignments)).toBe(false)
    expect(canAccessAssessment({ id: 's1', role: 'superuser' }, assessment, [])).toBe(true)
  })

  it('RF-02 an assignment of another evaluator to the same patient does not count', () => {
    expect(canAccessAssessment({ id: 'e3', role: 'evaluator' }, assessment, assignments)).toBe(false)
    expect(canAccessAssessment({ id: 'p1', role: 'evaluator' }, assessment, [])).toBe(false)
  })
})
