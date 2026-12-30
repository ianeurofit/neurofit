import { describe, expect, it } from 'vitest'
import { buildPlan } from '../../../shared/utils/plan'
import { isolationFactor, sleepFactor, templates } from '../../fixtures/planTemplates'

describe('buildPlan', () => {
  it('T-HU023-01 sets a goal at 30, 60 and 90 days for every modifiable factor', () => {
    const plan = buildPlan([sleepFactor, isolationFactor], templates, 'yellow')

    for (const factor of ['sleep', 'isolation']) {
      expect(plan.goals.filter(goal => goal.factor === factor).map(goal => goal.horizonDays)).toEqual([30, 60, 90])
    }
    expect(plan.referral).toBe('follow_up')
  })

  it('T-HU023-03 keeps the template when the rewrite loses the goal', () => {
    const plan = buildPlan([sleepFactor], templates, 'green', { 'sleep-30': { es: 'Duerme como quieras.' } })

    expect(plan.goals[0]!.text.es.action).toBe('Plantilla: sleep 30')
  })

  it('accepts a rewrite that keeps the goal and does not diagnose', () => {
    const plan = buildPlan([sleepFactor], templates, 'green', {
      'sleep-30': { es: 'Con calma: sleep 30.' },
      'sleep-60': { es: 'Tienes apnea, así que: sleep 60.' },
    })

    expect(plan.goals[0]!.text.es.action).toBe('Con calma: sleep 30.')
    expect(plan.goals[1]!.text.es.action).toBe('Plantilla: sleep 60')
  })
})
