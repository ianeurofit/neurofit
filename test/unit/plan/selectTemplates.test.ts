import { describe, expect, it } from 'vitest'
import { selectTemplates } from '../../../shared/utils/plan'
import { sleepFactor, template } from '../../fixtures/planTemplates'

describe('selectTemplates', () => {
  it('T-HU023-02 uses only the approved templates of the detected factors', () => {
    const approved = template('sleep', 30)
    const selected = selectTemplates([sleepFactor], [template('sleep', 30, 'draft'), approved, template('nutrition', 30)])

    expect(selected).toEqual([approved])
  })
})
