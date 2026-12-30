import { describe, expect, it } from 'vitest'
import { canFinish } from '../../../shared/utils/progress'
import type { Answer, AnswerValue } from '../../../shared/types/assessment'
import type { ImportQuestion } from '../../../shared/utils/importer'
import { test1Questions } from '../../fixtures/test-1'

/** Any valid answer for the question. */
function sample(question: ImportQuestion): AnswerValue {
  if (question.type === 'true_false') return true
  if (question.type === 'multiple_choice') return [question.options[0]!.value]
  if (question.type === 'single_choice') return question.options[0]!.value
  if (question.type === 'open_text') return 'texto'
  return 1
}

/** Every question of Test 1 answered, except `skip`, with `values` overriding the samples. */
function answered(values: Record<string, AnswerValue>, skip: string[] = []): Answer[] {
  return test1Questions
    .filter(question => !skip.includes(question.code))
    .map(question => ({ questionCode: question.code, value: values[question.code] ?? sample(question), state: 'answered' as const }))
}

describe('canFinish', () => {
  it('T-HU032-06 Test 1 with DAT_009 = true and DAT_010 unanswered can finish', () => {
    expect(canFinish(test1Questions, answered({ DAT_009: true }, ['DAT_010']))).toEqual({ ok: true })
  })

  it('T-HU032-06 with DAT_009 = false the unanswered DAT_010 is pending', () => {
    expect(canFinish(test1Questions, answered({ DAT_009: false }, ['DAT_010']))).toEqual({ ok: false, pending: ['DAT_010'] })
  })

  it('HU032 a declined required question is resolved; optional ones are never pending', () => {
    const answers = answered({ DAT_009: true }, ['DAT_010', 'NUT_013'])
      .map(answer => (answer.questionCode === 'SUB_001' ? { ...answer, value: null, state: 'declined' as const } : answer))
    expect(canFinish(test1Questions, answers)).toEqual({ ok: true })
  })

  it('T-HU011-06 one required question pending → ok: false with its code', () => {
    const questions = [{ code: 'A', required: true, dependsOn: null }, { code: 'B', required: true, dependsOn: null }]

    expect(canFinish(questions, [{ questionCode: 'A', value: 'x', state: 'answered' }])).toEqual({ ok: false, pending: ['B'] })
  })

  it('T-HU011-07 a required question answered "Prefiero no responder" (declined) is resolved', () => {
    const questions = [{ code: 'SUB_003', required: true, dependsOn: null }]

    expect(canFinish(questions, [{ questionCode: 'SUB_003', value: null, state: 'declined' }])).toEqual({ ok: true })
  })
})
