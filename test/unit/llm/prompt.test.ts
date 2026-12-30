import { describe, expect, it } from 'vitest'
import { buildSystemPrompt } from '../../../server/utils/llm/prompt'

const pending = (code: string, es: string, sensitive = false) =>
  ({ code, conversational_hint: { es, en: `${es} (en)`, ...(sensitive ? { sensitive: true } : {}) } })

describe('buildSystemPrompt', () => {
  it('T-HU033-04 a sensitive pending question adds the instruction to be tactful and that it can be declined', () => {
    const prompt = buildSystemPrompt([pending('SUB_003', 'Averigua si toma alcohol.', true)], 'es')

    expect(prompt).toContain('Averigua si toma alcohol.')
    expect(prompt).toMatch(/tacto/i)
    expect(prompt).toMatch(/no responder/i)
  })

  it('HU033 without sensitive questions there is no tact instruction; hints follow the locale', () => {
    const prompt = buildSystemPrompt([pending('MEM_001', 'Averigua si olvida conversaciones.')], 'en')

    expect(prompt).toContain('Averigua si olvida conversaciones. (en)')
    expect(prompt).not.toMatch(/tacto|tact/i)
    expect(prompt).toMatch(/English/)
  })
})
