import { describe, expect, it } from 'vitest'
import { interpret } from '../../../shared/utils/nlMapping'
import type { MappableQuestion } from '../../../shared/utils/nlMapping'

const option = (value: string) => ({ value, label: { es: value }, score: null, isExclusive: false })
const q = (type: MappableQuestion['type'], values: string[] = []): MappableQuestion => ({ type, options: values.map(option), examples: [] })

describe('interpret', () => {
  it('reads the words according to the question', () => {
    expect(interpret(q('single_choice', ['never', 'rarely', 'sometimes', 'often', 'always']), 'casi siempre', 'es')).toEqual({ kind: 'value', value: 'often', confidence: 0.85 })
    expect(interpret(q('numeric_free'), 'cinco y media', 'es')).toEqual({ kind: 'value', value: 5.5, confidence: 1 })
    expect(interpret(q('true_false'), 'depende', 'es')).toEqual({ kind: 'clarify' })
    expect(interpret(q('numeric_scale'), 'bastante', 'es')).toEqual({ kind: 'anchor' })
    expect(interpret(q('open_text'), 'lo que sea', 'es')).toEqual({ kind: 'unknown' })
  })

  it('tries the other language when the active one says nothing', () => {
    expect(interpret(q('true_false'), 'of course', 'es')).toMatchObject({ kind: 'value', value: true })
  })
})
