import { describe, expect, it } from 'vitest'
import { buildSystemPrompt, selectNextTopics } from '../../../server/utils/llm/prompt'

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

  it('T-HU018-02 leaves out what is resolved, except what has to be confirmed', () => {
    const questions = [pending('A_001', 'Primera.'), pending('B_001', 'Segunda.'), pending('C_001', 'Tercera.')]
    const prompt = buildSystemPrompt(questions, 'es', [
      { questionCode: 'A_001', value: 'x', state: 'answered' },
      { questionCode: 'B_001', value: 'x', state: 'answered', needsConfirmation: true },
    ])

    expect(prompt).not.toContain('A_001')
    expect(prompt).toContain('B_001: Segunda. [confirmar]')
    expect(prompt).toContain('C_001')
  })

  it('T-HU018-03 with nothing pending it asks to sum up and wait for a yes', () => {
    const prompt = buildSystemPrompt([pending('A_001', 'Primera.')], 'es', [{ questionCode: 'A_001', value: 'x', state: 'answered' }])

    expect(prompt).toMatch(/resume/i)
    expect(prompt).toMatch(/confirme/i)
  })

  it('T-HU015-01 has the hints of the pending questions only, and the language', () => {
    const questions = [pending('SLP_001', 'Horas.'), pending('SLP_003', 'Despertares.'), pending('MEM_001', 'Olvidos.'), pending('MEM_002', 'Otra.')]
    const prompt = buildSystemPrompt(questions, 'en', [{ questionCode: 'MEM_002', value: 'x', state: 'answered' }])

    for (const hint of ['Horas. (en)', 'Despertares. (en)', 'Olvidos. (en)']) expect(prompt).toContain(hint)
    expect(prompt).not.toContain('Otra.')
    expect(prompt).toContain('Answer only in English.')
    expect(prompt).toMatch(/do not list questions/i)
  })

  it('HU015 says which values each question takes', () => {
    const prompt = buildSystemPrompt([{ ...pending('SLP_003', 'Despertares.'), type: 'single_choice', options: [{ value: 'never' }, { value: 'often' }] }], 'es')

    expect(prompt).toContain('never | often')
  })

  it('T-HU015-02 goes on with the section of the last topic, then the order of the test', () => {
    const codes = [{ code: 'MEM_001' }, { code: 'SLP_002' }, { code: 'MEM_002' }, { code: 'SLP_003' }]

    expect(selectNextTopics(codes, ['SLP_001'])).toEqual(['SLP_002', 'SLP_003', 'MEM_001', 'MEM_002'])
    expect(selectNextTopics(codes, [])).toEqual(['MEM_001', 'SLP_002', 'MEM_002', 'SLP_003'])
  })
})
