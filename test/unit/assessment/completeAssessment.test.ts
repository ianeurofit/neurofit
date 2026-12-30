import { describe, expect, it } from 'vitest'
import { completeAssessment } from '../../../shared/utils/assessment'
import { saveAnswer } from '../../../server/utils/saveAnswer'
import type { Answer } from '../../../shared/types/assessment'

const questions = [
  { code: 'DAT_009', required: true, dependsOn: null },
  { code: 'DAT_010', required: true, dependsOn: { questionCode: 'DAT_009', op: 'eq' as const, value: false } },
  { code: 'MEM_001', required: true, dependsOn: null },
]
const answered = (questionCode: string, value: Answer['value']): Answer => ({ questionCode, value, state: 'answered' })
const now = new Date('2026-11-24T10:00:00Z')

describe('completeAssessment', () => {
  it('T-HU011-08 with everything resolved it becomes completed with completed_at', () => {
    const result = completeAssessment({ status: 'in_progress' }, questions, [answered('DAT_009', true), answered('MEM_001', 'often')], now)

    expect(result).toEqual({ ok: true, update: { status: 'completed', completed_at: '2026-11-24T10:00:00.000Z' }, notApplicable: [] })
  })

  it('T-HU011-08 answers now hidden by a condition become not_applicable', () => {
    const answers = [answered('DAT_009', true), answered('DAT_010', 'familia'), answered('MEM_001', 'often')]

    expect(completeAssessment({ status: 'in_progress' }, questions, answers, now)).toMatchObject({ ok: true, notApplicable: ['DAT_010'] })
  })

  it('RF-06 with required questions pending it is not completed', () => {
    expect(completeAssessment({ status: 'in_progress' }, questions, [answered('DAT_009', false)], now))
      .toEqual({ ok: false, code: 'pending_questions', pending: ['DAT_010', 'MEM_001'] })
  })

  it('RF-08 a completed assessment cannot be completed again', () => {
    expect(completeAssessment({ status: 'completed' }, questions, [], now)).toEqual({ ok: false, code: 'assessment_closed', pending: [] })
  })

  it('T-HU011-09 saving an answer in a completed assessment answers assessment_closed', async () => {
    const run = saveAnswer({
      loadAssessment: async () => ({ id: 'a1', status: 'completed', test_id: 't1', test_version: 1 }),
      loadQuestion: async () => null,
      upsert: async () => ({ answered_at: '' }),
    }, { assessmentId: 'a1', questionCode: 'MEM_001', body: { value: 'often' }, userId: 'p1', role: 'user' })

    await expect(run).rejects.toMatchObject({ statusCode: 409, data: { code: 'assessment_closed' } })
  })
})
