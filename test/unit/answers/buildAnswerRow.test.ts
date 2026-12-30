import { describe, expect, it } from 'vitest'
import { buildAnswerRow } from '../../../server/utils/answers'
import type { QuestionOption } from '../../../shared/types/assessment'

const f5: QuestionOption[] = [['never', 0], ['sometimes', 2], ['often', 3]].map(([value, score]) => ({ value: value as string, label: { es: value as string }, score: score as number, isExclusive: false }))
const question = { id: 'q-mem-001', type: 'single_choice' as const, options: f5 }
const at = new Date('2026-11-24T10:00:00Z')

describe('buildAnswerRow', () => {
  it('T-HU014-01 an answer from the conversation keeps its source, confidence, evidence and score', () => {
    const row = buildAnswerRow(question, 'often', {
      assessmentId: 'a1', answeredBy: 'p1', source: 'conversation', confidence: 0.82,
      evidence: 'Me pasa bastante seguido', now: at,
    })

    expect(row).toEqual({
      assessment_id: 'a1', question_id: 'q-mem-001', value: { v: 'often' }, state: 'answered', score: 3,
      source: 'conversation', confidence: 0.82, evidence: 'Me pasa bastante seguido', needs_confirmation: false,
      answered_by: 'p1', answered_at: '2026-11-24T10:00:00.000Z',
    })
  })

  it('RF-01 a form answer has no confidence nor evidence', () => {
    expect(buildAnswerRow(question, 'sometimes', { assessmentId: 'a1', answeredBy: 'p1', source: 'form', now: at }))
      .toMatchObject({ value: { v: 'sometimes' }, score: 2, source: 'form', confidence: null, evidence: null })
  })

  it('RF-01 "Prefiero no responder" is stored as declined, with no value nor score', () => {
    expect(buildAnswerRow(question, null, { assessmentId: 'a1', answeredBy: 'p1', source: 'form', state: 'declined', now: at }))
      .toMatchObject({ value: null, state: 'declined', score: null })
  })

  it('RF-01 a value given as declined still drops its value', () => {
    expect(buildAnswerRow(question, 'often', { assessmentId: 'a1', answeredBy: 'p1', source: 'form', state: 'declined', now: at }))
      .toMatchObject({ value: null, state: 'declined', score: null })
  })

  it('RF-01 a low-confidence extraction can ask for confirmation', () => {
    expect(buildAnswerRow(question, 'often', { assessmentId: 'a1', answeredBy: 'p1', source: 'conversation', confidence: 0.4, needsConfirmation: true, now: at }))
      .toMatchObject({ needs_confirmation: true, confidence: 0.4 })
  })
})
