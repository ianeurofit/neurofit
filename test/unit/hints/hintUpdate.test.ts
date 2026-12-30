import { describe, expect, it } from 'vitest'
import { hintUpdate, normalizeHint } from '../../../shared/utils/hints'

const option = (value: string) => ({ value, label: { es: value }, score: null, isExclusive: false })
const question = { code: 'DAT_009', type: 'true_false' as const, options: [] }
const f5 = { code: 'MEM_001', type: 'single_choice' as const, options: ['never', 'rarely', 'sometimes', 'often', 'always'].map(option) }

describe('hintUpdate (PATCH /api/admin/questions/:id/hint)', () => {
  it('HU033 a draft can be saved incomplete', () => {
    expect(hintUpdate({ conversationalHint: { es: 'Averigua si vive solo.' } }, question)).toEqual({
      ok: true,
      hint: { es: 'Averigua si vive solo.' },
      status: 'draft',
    })
  })

  it('HU033 CA-04 approving needs a complete hint: every problem is returned', () => {
    expect(hintUpdate({ conversationalHint: { es: 'Averigua.' }, status: 'approved' }, f5)).toEqual({
      ok: false,
      errors: [
        { field: 'conversationalHint.en', code: 'missing_locale' },
        { field: 'conversationalHint.examples.es', code: 'examples_count' },
        { field: 'conversationalHint.examples.en', code: 'examples_count' },
      ],
    })
    expect(hintUpdate({ conversationalHint: { es: 'a', en: 'b' }, status: 'approved' }, question))
      .toEqual({ ok: true, hint: { es: 'a', en: 'b' }, status: 'approved' })
  })

  it('HU033 an unknown status is invalid_status', () => {
    expect(hintUpdate({ conversationalHint: { es: 'a' }, status: 'maybe' }, question))
      .toEqual({ ok: false, errors: [{ field: 'status', code: 'invalid_status' }] })
  })
})

describe('normalizeHint', () => {
  it('T-HU017-08 keeps the phrases of a hint whose text is not written yet', () => {
    const examples = [{ text: 'vivo con mi perro', locale: 'es', value: 'no' }]

    expect(normalizeHint({ es: '', en: '', examples })).toEqual({ es: '', examples })
  })

  it('HU033 RF-01 keeps es, en, examples and sensitive; trims and drops empty parts', () => {
    expect(normalizeHint({
      es: ' Averigua. ', en: '', sensitive: true, extra: 'x',
      examples: [{ text: ' casi nunca ', locale: 'es', value: 'rarely' }, { text: '', locale: 'es', value: 'never' }, { text: 'x', locale: 'fr', value: 'never' }],
    })).toEqual({ es: 'Averigua.', sensitive: true, examples: [{ text: 'casi nunca', locale: 'es', value: 'rarely' }] })
    expect(normalizeHint({ es: '', en: '' })).toBeNull()
    expect(normalizeHint('texto')).toBeNull()
  })
})
