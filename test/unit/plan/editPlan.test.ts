import { describe, expect, it, vi } from 'vitest'
import { editPlan } from '../../../server/utils/plan'
import { buildPlan } from '../../../shared/utils/plan'
import { sleepFactor, templates } from '../../fixtures/planTemplates'

const plan = buildPlan([sleepFactor], templates, 'yellow')
const row = { id: 'r1', assessment_id: 'a1', recommendation_plan: plan }

function deps() {
  return { latest: vi.fn(async () => structuredClone(row)), insertVersion: vi.fn(async () => {}) }
}

describe('editPlan', () => {
  it('T-HU023-06 saves a new version and keeps the previous one', async () => {
    const d = deps()
    const edited = await editPlan(d, 'a1', { goals: [{ id: 'sleep-30', goal: 'Acostarse a las 22:00', action: 'Apaga pantallas antes.' }] }, 'e1')

    expect(edited.goals[0]!.text.es).toEqual({ goal: 'Acostarse a las 22:00', action: 'Apaga pantallas antes.' })
    expect(edited.goals[0]!.text.en).toEqual(edited.goals[0]!.text.es)
    expect(edited.editedBy).toBe('e1')
    // The new version is inserted; the stored row is never changed.
    expect(d.insertVersion).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1' }), edited)
    expect(row.recommendation_plan.goals[0]!.text.es.goal).toBe('sleep 30')
  })

  it('refuses a diagnosis, an unknown goal and an empty text', async () => {
    const run = (change: unknown) => editPlan(deps(), 'a1', change, 'e1')

    await expect(run({ goals: [{ id: 'sleep-30', goal: 'Dormir', action: 'Usted padece demencia.' }] })).rejects.toMatchObject({ statusCode: 422, data: { code: 'diagnosis_not_allowed' } })
    await expect(run({ goals: [{ id: 'sleep-45', goal: 'x', action: 'y' }] })).rejects.toMatchObject({ statusCode: 422 })
    await expect(run({ goals: [{ id: 'sleep-30', goal: ' ', action: 'y' }] })).rejects.toMatchObject({ statusCode: 422 })
    await expect(run(null)).rejects.toMatchObject({ statusCode: 422 })
  })
})
