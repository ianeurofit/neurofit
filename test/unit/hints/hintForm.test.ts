import { describe, expect, it } from 'vitest'
import { emptyQuestionForm, formToQuestionBody, questionToForm } from '../../../shared/utils/questions'
import type { QuestionDetail } from '../../../shared/types/assessment'

const detail = (hint: QuestionDetail['conversational_hint']): QuestionDetail => ({
  id: 'q1', test_id: 't1', section_id: 's1', code: 'SUB_003', prompt: { es: '¿Bebes?' }, type: 'true_false', config: {},
  required: true, allows_decline: true, position: 1, variable: null, direction: 'higher_is_risk', weight: null, source: null,
  conversational_hint: hint, doc_ref: null, clinical_note: null, depends_on: null, active: true, options: [], hint_status: 'approved',
})

describe('hint in the question form (HU033)', () => {
  it('HU033 RF-01 the form keeps examples and the sensitive mark both ways', () => {
    const hint = { es: 'Averigua.', en: 'Find out.', sensitive: true, examples: [{ text: 'a veces', locale: 'es' as const, value: 'sometimes' }] }
    const form = questionToForm(detail(hint))

    expect(form.hint).toEqual({ es: 'Averigua.', en: 'Find out.', sensitive: true, examples: [{ text: 'a veces', locale: 'es', value: 'sometimes' }] })
    expect(formToQuestionBody(form).conversationalHint).toEqual(hint)

    form.hint.examples[0]!.text = 'cambiado'
    expect(hint.examples[0]!.text).toBe('a veces')
  })

  it('HU033 an empty hint is sent as null', () => {
    expect(emptyQuestionForm('s1').hint).toEqual({ es: '', en: '', examples: [], sensitive: false })
    expect(formToQuestionBody({ ...emptyQuestionForm('s1'), code: 'X_01', promptEs: '¿?' }).conversationalHint).toBeNull()
  })
})
