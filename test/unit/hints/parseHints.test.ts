import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseHintsMarkdown, validateHint } from '../../../shared/utils/hints'
import { test1Questions } from '../../fixtures/test-1'

const hintsMarkdown = readFileSync(new URL('../../../docs/test-1-hints.md', import.meta.url), 'utf8')

const block = (status: string) => [
  '### MEM_001 · ¿Olvidas? · F5',
  '',
  `- **Estado:** ${status}`,
  '- **Sensible:** no',
  '- **es:** Averigua con qué frecuencia.',
  '- **en:** Find out how often.',
  '- **Ejemplos es:**',
  '  - «casi nunca» → `rarely`',
  '  - «siempre» → `always`',
  '- **Ejemplos en:**',
  '  - "hardly ever" → `rarely`',
  '  - "always" → `always`',
  '- **Nota de revisión:** no se carga',
].join('\n')

describe('parseHintsMarkdown', () => {
  it('HU033 reads a block: texts, examples by language, sensitive and status', () => {
    expect(parseHintsMarkdown(block('aprobada'))).toEqual({
      hints: [{
        line: 1,
        code: 'MEM_001',
        status: 'approved',
        hint: {
          es: 'Averigua con qué frecuencia.',
          en: 'Find out how often.',
          examples: [
            { text: 'casi nunca', locale: 'es', value: 'rarely' },
            { text: 'siempre', locale: 'es', value: 'always' },
            { text: 'hardly ever', locale: 'en', value: 'rarely' },
            { text: 'always', locale: 'en', value: 'always' },
          ],
        },
      }],
      errors: [],
    })
    expect(parseHintsMarkdown(block('borrador')).hints[0]!.status).toBe('draft')
  })

  it('HU033 an unknown status or a repeated code is an error of its line', () => {
    expect(parseHintsMarkdown(`${block('quizás')}\n\n${block('borrador')}`).errors).toEqual([
      { line: 1, code: 'invalid_status', questionCode: 'MEM_001' },
      { line: 15, code: 'duplicate_code', questionCode: 'MEM_001' },
    ])
  })

  it('HU033 CA-01 docs/test-1-hints.md has a valid hint for each of the 124 questions', () => {
    const { hints, errors } = parseHintsMarkdown(hintsMarkdown)
    expect(errors).toEqual([])
    expect(hints.map(item => item.code).sort()).toEqual(test1Questions.map(item => item.code).sort())

    const problems = hints.flatMap((item) => {
      const question = test1Questions.find(entry => entry.code === item.code)!
      return validateHint({ code: question.code, type: question.type!, options: question.options, conversational_hint: item.hint })
        .map(error => `${item.code} ${error.field} ${error.code}`)
    })
    expect(problems).toEqual([])
  })
})
