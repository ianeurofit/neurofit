import { describe, expect, it } from 'vitest'
import { parseTestMarkdown, previewImport } from '../../../shared/utils/importer'
import { scales } from './fixtures'

/** One module whose table has a Condición column. */
const withConditions = (rows: string[]) => [
  '## Módulo 1 · Datos (`DAT`)',
  '',
  '| ID | Ref | Pregunta | Tipo | Opciones | Condición |',
  '|---|---|---|---|---|---|',
  '| DAT_001 | — | ¿Vives solo/a? | SN | | |',
  '| DAT_002 | — | ¿Desde cuándo? | OU | Menos de 3 meses · No he notado cambios | |',
  '| DAT_003 | — | Usar el teléfono | IND | | |',
  '| DAT_004 | — | Usar el transporte | IND | | |',
  ...rows,
].join('\n')

const conditionOf = (md: string, code: string) =>
  parseTestMarkdown(md, { scales }).test.sections[0]!.questions.find(question => question.code === code)!.dependsOn

describe('parseTestMarkdown · Condición column (HU032)', () => {
  it('HU032 "CODE = Sí/No" on a yes/no question is eq with a boolean', () => {
    const md = withConditions(['| DAT_005 | — | ¿Con quién? | OPEN | | DAT_001 = No |'])
    expect(conditionOf(md, 'DAT_005')).toEqual({ questionCode: 'DAT_001', op: 'eq', value: false })
  })

  it('HU032 "CODE ≠ label" on a choice question is neq with the option value', () => {
    const md = withConditions(['| DAT_005 | — | ¿Cómo? | OPEN | | DAT_002 ≠ No he notado cambios |'])
    expect(conditionOf(md, 'DAT_005')).toEqual({ questionCode: 'DAT_002', op: 'neq', value: 'no_he_notado_cambios' })
  })

  it('HU032 "alguna de A–B = label" is any_eq over the range of codes', () => {
    const md = withConditions(['| DAT_005 | — | ¿Es nuevo? | SN | | alguna de DAT_003–DAT_004 = Necesita ayuda |'])
    expect(conditionOf(md, 'DAT_005')).toEqual({
      questionCode: 'DAT_003', questionCodes: ['DAT_003', 'DAT_004'], op: 'any_eq', value: 'needs_help',
    })
  })

  it('HU032 an empty cell is no condition; a table without the column leaves it undefined', () => {
    const md = withConditions([])
    expect(conditionOf(md, 'DAT_001')).toBeNull()
    const plain = '## Módulo 1 · Datos (`DAT`)\n\n| ID | Ref | Pregunta | Tipo |\n|---|---|---|---|\n| DAT_001 | — | ¿Vives solo/a? | SN |'
    expect(conditionOf(plain, 'DAT_001')).toBeUndefined()
  })

  it('HU032 an unknown code, an unknown label or an unreadable cell are errors of the row', () => {
    const md = withConditions([
      '| DAT_005 | — | A | OPEN | | XYZ_999 = Sí |',
      '| DAT_006 | — | B | OPEN | | DAT_002 = Quizás |',
      '| DAT_007 | — | C | OPEN | | cuando quiera |',
    ])
    expect(previewImport(parseTestMarkdown(md, { scales })).errors).toEqual([
      { line: 9, questionCode: 'DAT_005', code: 'unknown_question', field: 'dependsOn.questionCode' },
      { line: 10, questionCode: 'DAT_006', code: 'invalid_value', field: 'dependsOn.value' },
      { line: 11, questionCode: 'DAT_007', code: 'invalid_condition', field: 'dependsOn' },
    ])
  })
})
