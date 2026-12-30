import { describe, expect, it, vi } from 'vitest'
import { resumeAssessment } from '../../../server/utils/assessmentResume'
import { assertWritable } from '../../../server/utils/answers'
import { completeAssessment } from '../../../shared/utils/assessment'
import { runTool } from '../../../server/utils/llm/tools'
import { saveCall, toolContext } from '../../fixtures/toolContext'
import type { AssessmentStatus } from '../../../shared/types/assessment'

const deps = (status: AssessmentStatus | null, versions = ['1.0.0']) => ({
  load: async () => (status ? { status, patientId: 'p1' } : null),
  loadConsents: async () => versions.map((version, i) => ({ id: `c${i}`, version })),
  currentConsentVersion: async () => '1.0.0',
  resume: vi.fn(async () => {}),
})

describe('abandoned assessment', () => {
  it('T-HU018-06 resuming puts it back in progress with the consent in force', async () => {
    const d = deps('abandoned')

    expect(await resumeAssessment(d, 'a1')).toEqual({ id: 'a1', status: 'in_progress' })
    expect(d.resume).toHaveBeenCalledWith('a1', 'c0')
  })

  it.each([
    [null, ['1.0.0'], 404],
    ['completed', ['1.0.0'], 409],
    ['in_progress', ['1.0.0'], 409],
    ['abandoned', ['0.9.0'], 409],
  ] as const)('T-HU018-06 %s with consents %o answers %i', async (status, versions, statusCode) => {
    await expect(resumeAssessment(deps(status, [...versions]), 'a1')).rejects.toMatchObject({ statusCode })
  })

  it('T-HU018-06 takes no answers and cannot be finished until resumed', async () => {
    const version = { test_id: 't1', test_version: 1 }
    expect(() => assertWritable({ status: 'abandoned', ...version }, version)).toThrow(expect.objectContaining({ statusCode: 409 }))
    expect(completeAssessment({ status: 'abandoned' }, [], [])).toMatchObject({ ok: false, code: 'assessment_abandoned' })

    const { ctx, written } = toolContext({ status: 'abandoned' })
    expect(await runTool(saveCall('SLP_001', '3'), ctx)).toMatchObject({ ok: false, error: 'assessment_abandoned', stop: true })
    expect(written).toEqual([])
  })
})
