import { describe, expect, it, vi } from 'vitest'
import { saveAnswer } from '../../../server/utils/saveAnswer'
import type { SaveAnswerDeps, SaveQuestion } from '../../../server/utils/saveAnswer'

const scale: SaveQuestion = {
  id: 'q-scale', code: 'SLP_010', test_id: 't1', type: 'numeric_scale', config: { min: 1, max: 10 }, options: [],
  required: true, allows_decline: false, active: true,
}
const open: SaveQuestion = { ...scale, id: 'q-open', code: 'MEM_012', type: 'open_text', config: { maxLength: 1000 }, required: false, allows_decline: true }

function deps(extra: Partial<SaveAnswerDeps> = {}) {
  const upsert = vi.fn(async (row: { answered_at: string }) => ({ answered_at: row.answered_at }))
  const value: SaveAnswerDeps = {
    loadAssessment: async () => ({ id: 'a1', status: 'in_progress', test_id: 't1', test_version: 1 }),
    loadQuestion: async (_testId, code) => [scale, open].find(question => question.code === code) ?? null,
    upsert,
    ...extra,
  }
  return { deps: value, upsert }
}

const input = (questionCode: string, body: unknown, role: 'user' | 'evaluator' = 'user') =>
  ({ assessmentId: 'a1', questionCode, body, userId: 'p1', role })

async function failure(run: Promise<unknown>) {
  try {
    await run
    return null
  }
  catch (error) {
    const { statusCode, data } = error as { statusCode: number, data?: { code?: string } }
    return { statusCode, code: data?.code }
  }
}

describe('saveAnswer (PUT /api/assessments/:id/answers/:questionCode)', () => {
  it('T-HU013-07 a value out of range sent to the API is rejected with 422 out_of_range and nothing is saved', async () => {
    const { deps: d, upsert } = deps()

    expect(await failure(saveAnswer(d, input('SLP_010', { value: 11 })))).toEqual({ statusCode: 422, code: 'out_of_range' })
    expect(upsert).not.toHaveBeenCalled()
  })

  it('RF-05 a valid answer is saved with its score, source and the trimmed value', async () => {
    const { deps: d, upsert } = deps()

    const result = await saveAnswer(d, input('SLP_010', { value: 7 }))

    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
      assessment_id: 'a1', question_id: 'q-scale', value: { v: 7 }, state: 'answered', score: 7, source: 'form', answered_by: 'p1',
    }))
    expect(result).toMatchObject({ questionCode: 'SLP_010', value: 7, state: 'answered' })
    expect(result).not.toHaveProperty('score')
  })

  it('RF-05 an evaluator saves as evaluator; text is trimmed', async () => {
    const { deps: d, upsert } = deps()

    await saveAnswer(d, input('MEM_012', { value: '  olvido nombres  ' }, 'evaluator'))

    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ value: { v: 'olvido nombres' }, source: 'evaluator' }))
  })

  it('HU012 RF-03 / RF-04 the answer comes back with its source and author, never the score', async () => {
    const { deps: d, upsert } = deps()

    const saved = await saveAnswer(d, { ...input('SLP_010', { value: 7 }, 'evaluator'), userId: 'e1' })

    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ source: 'evaluator', answered_by: 'e1' }))
    expect(saved).toMatchObject({ questionCode: 'SLP_010', value: 7, source: 'evaluator' })
    expect(saved).not.toHaveProperty('score')
  })

  it('RF-05 "Prefiero no responder" only where the question allows it', async () => {
    const { deps: d, upsert } = deps()

    await saveAnswer(d, input('MEM_012', { declined: true }))
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ value: null, state: 'declined', score: null }))
    expect(await failure(saveAnswer(d, input('SLP_010', { declined: true })))).toEqual({ statusCode: 422, code: 'decline_not_allowed' })
  })

  it('RF-06 a closed assessment, a question of another version and an unknown assessment', async () => {
    const closed = deps({ loadAssessment: async () => ({ id: 'a1', status: 'completed', test_id: 't1', test_version: 1 }) })
    expect(await failure(saveAnswer(closed.deps, input('SLP_010', { value: 5 })))).toEqual({ statusCode: 409, code: 'assessment_closed' })

    const { deps: d } = deps()
    expect(await failure(saveAnswer(d, input('XXX_999', { value: 5 })))).toEqual({ statusCode: 422, code: 'question_not_in_version' })
    expect(await failure(saveAnswer(deps({ loadQuestion: async () => ({ ...scale, active: false }) }).deps, input('SLP_010', { value: 5 }))))
      .toEqual({ statusCode: 422, code: 'question_not_in_version' })

    const missing = deps({ loadAssessment: async () => null })
    expect(await failure(saveAnswer(missing.deps, input('SLP_010', { value: 5 })))).toEqual({ statusCode: 404, code: 'assessment_not_found' })
  })

  it('RF-05 a body without value is a required answer', async () => {
    const { deps: d } = deps()
    expect(await failure(saveAnswer(d, input('SLP_010', null)))).toEqual({ statusCode: 422, code: 'required' })
  })
})
