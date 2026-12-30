import { describe, expect, it } from 'vitest'
import { buildPlan } from '../../../shared/utils/plan'
import { planPdf } from '../../../shared/utils/planPdf'
import { isolationFactor, sleepFactor, templates } from '../../fixtures/planTemplates'

describe('planPdf', () => {
  it('T-HU023-07 writes a PDF of the plan', () => {
    const pdf = planPdf(buildPlan([sleepFactor, isolationFactor], templates, 'orange'), 'es', {
      title: 'Plan de recomendaciones', disclaimer: 'No es un diagnóstico.', referral: 'Valoración recomendada', horizon: days => `A ${days} días`, factor: code => code,
    })
    const text = Buffer.from(pdf).toString('latin1')

    expect(text.startsWith('%PDF')).toBe(true)
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true)
    expect(text).toContain('No es un diagnóstico.')
    expect(text).toContain('A 90 días')
  })
})
