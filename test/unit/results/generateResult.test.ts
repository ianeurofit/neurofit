import { describe, expect, it, vi } from 'vitest'
import { buildResult, generateResult, listAlerts, presentResult } from '../../../server/utils/results'
import type { ResultDeps } from '../../../server/utils/results'
import { rapidDecline } from '../../fixtures/alertRules'
import { profileQuestions, profiles, scoringModel } from '../../fixtures/profiles'

const priority = profiles.find(profile => profile.name === 'Valoración prioritaria')!
const built = buildResult(profileQuestions, priority.answers, [], scoringModel)

function deps(over: Partial<ResultDeps> = {}) {
  return {
    loadAssessment: vi.fn(async () => ({ status: 'completed', testCode: 'TEST_1', testId: 't1' })),
    latest: vi.fn(async () => null),
    loadInputs: vi.fn(async () => ({ questions: profileQuestions, answers: priority.answers, rules: [] })),
    insert: vi.fn(async () => {}),
    scheduleReminders: vi.fn(async () => {}),
    ...over,
  } satisfies ResultDeps
}

describe('results generation', () => {
  it('stores the index, the findings, the factors and the highest level', () => {
    expect(built.model_version).toBe(scoringModel.version)
    expect(built.brain_index.overall).not.toBeNull()
    expect(built.findings.areas.length).toBe(scoringModel.areas.length)
    expect(built.findings.alerts.length).toBeGreaterThan(0)
    expect(built.risk_factors.future_risk.modifiable.length).toBeGreaterThan(0)
    expect(['orange', 'red']).toContain(built.alert_level)
  })

  it('does not repeat an alert that a rule already raises', () => {
    const answers = [{ questionCode: 'DAT_014', value: 'han_empeorado_rapidamente', state: 'answered' as const }]
    const codes = buildResult(profileQuestions, answers, [rapidDecline], scoringModel).findings.alerts.map(alert => alert.code)

    expect(codes).toEqual([rapidDecline.code])
  })

  it('writes a result for a completed assessment, once per model version', async () => {
    const first = deps()
    await generateResult(first, 'a1', scoringModel)
    expect(first.insert).toHaveBeenCalledOnce()
    expect(first.scheduleReminders).toHaveBeenCalledWith('a1', expect.any(Array))

    const again = deps({ latest: vi.fn(async () => ({ model_version: scoringModel.version })) })
    await generateResult(again, 'a1', scoringModel)
    expect(again.insert).not.toHaveBeenCalled()
  })

  it('refuses an assessment that is missing, open or without a model', async () => {
    const run = (assessment: Awaited<ReturnType<ResultDeps['loadAssessment']>>) =>
      generateResult(deps({ loadAssessment: async () => assessment }), 'a1', scoringModel)

    await expect(run(null)).rejects.toMatchObject({ statusCode: 404 })
    await expect(run({ status: 'in_progress', testCode: 'TEST_1', testId: 't1' })).rejects.toMatchObject({ statusCode: 409 })
    await expect(run({ status: 'completed', testCode: 'OTHER', testId: 't2' })).rejects.toMatchObject({ statusCode: 422 })
  })

  it('HU020 CA-03 keeps the supporting answers for the evaluator only', () => {
    const row = { ...built, generated_at: '2026-12-30T00:00:00Z' }
    const patient = presentResult(row, 'patient')
    const evaluator = presentResult(row, 'evaluator')

    expect(patient.findings.every(finding => finding.evidence.length === 0)).toBe(true)
    expect(patient.factors.future_risk.modifiable.every(factor => factor.evidence.length === 0)).toBe(true)
    expect(evaluator.findings.some(finding => finding.evidence.length > 0)).toBe(true)
  })

  it('HU036 CA-03 lists the alerts of the latest result of each assessment, highest first', () => {
    const alert = (code: string, level: 'yellow' | 'orange') => ({ code, level, message: { es: code } })
    const list = listAlerts([
      { assessment_id: 'a1', patientName: 'Ana', generated_at: '2026-12-02', findings: { alerts: [alert('NEW', 'yellow')] } },
      { assessment_id: 'a1', patientName: 'Ana', generated_at: '2026-12-01', findings: { alerts: [alert('OLD', 'orange')] } },
      { assessment_id: 'a2', patientName: 'Luis', generated_at: '2026-12-01', findings: { alerts: [alert('HIGH', 'orange')] } },
    ])

    expect(list.map(item => item.code)).toEqual(['HIGH', 'NEW'])
    expect(list[0]).toMatchObject({ patientName: 'Luis', assessedAt: '2026-12-01' })
  })
})
