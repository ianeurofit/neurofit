import { describe, expect, it } from 'vitest'
import { parseScoringModel } from '../../../shared/utils/scoringModel'
import { modelDocument, profileQuestions } from '../../fixtures/profiles'

const copy = () => structuredClone(modelDocument)

describe('scoring model document', () => {
  it('reads version, preliminary flag, areas, thresholds and alerts', () => {
    const model = parseScoringModel(modelDocument)

    expect(model.version).toBe(modelDocument.model_version)
    expect(model.preliminary).toBe(modelDocument.preliminary)
    expect(model.areas).toHaveLength(modelDocument.areas.length)
    expect(model.alerts).toHaveLength(Object.keys(modelDocument.alert_answers).length)
  })

  it('only names questions of the Test 1', () => {
    const codes = new Set(profileQuestions.map(question => question.code))
    const model = parseScoringModel(modelDocument)

    for (const code of [...Object.keys(model.weights), ...model.alerts.map(alert => alert.code)]) expect(codes).toContain(code)
  })

  it('rejects a replacement document with problems, listing all of them', () => {
    const broken = copy()
    broken.weights.MEM_001 = -1
    delete broken.thresholds_upper_bound.Memoria
    delete broken.alert_messages.SLP_007

    expect(() => parseScoringModel(broken)).toThrow(/MEM_001[\s\S]*Memoria[\s\S]*SLP_007/)
  })
})
