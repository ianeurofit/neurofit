import { describe, expect, it } from 'vitest'
import { redactForLLM } from '../../../shared/utils/privacy'

describe('redaction before the AI provider', () => {
  it('T-HU025-04 removes name, email, phone and document', () => {
    const out = redactForLLM('Soy Ana Pérez, ana@x.com, 3001234567, CC 1020304050')

    for (const secret of ['Ana', 'Pérez', 'ana@x.com', '3001234567', '1020304050']) expect(out).not.toContain(secret)
  })

  it('removes the known name of the patient wherever it appears', () => {
    expect(redactForLLM('A ana le cuesta dormir, dice Pérez', ['Ana Pérez'])).toBe('A [nombre] le cuesta dormir, dice [nombre]')
  })

  it('keeps what the assessment needs: ages, amounts, dates and phrases', () => {
    const text = 'Tengo 62 años, duermo 5 horas desde 2026-01-15 y soy muy olvidadizo'

    expect(redactForLLM(text)).toBe(text)
  })

  it('removes formatted phones and documents', () => {
    expect(redactForLLM('Llámame al +57 300 123 4567. Mi cédula es 1.020.304.050')).not.toMatch(/\d{3}/)
  })
})
