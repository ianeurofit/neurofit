import { describe, expect, it } from 'vitest'
import { assertNoDiagnosis } from '../../../shared/utils/safety'

describe('assertNoDiagnosis', () => {
  it('T-HU015-04 stops a diagnosis and lets an observation through', () => {
    expect(assertNoDiagnosis('Tienes Alzheimer').safe).toBe(false)
    expect(assertNoDiagnosis('Sueles dormir 6 horas').safe).toBe(true)
    expect(assertNoDiagnosis('you have dementia', 'en')).toMatchObject({ safe: false, replacement: expect.any(String) })
  })
})
