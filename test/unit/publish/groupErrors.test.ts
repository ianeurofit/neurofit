import { describe, expect, it } from 'vitest'
import { groupErrors } from '../../../shared/utils/publish'
import type { PublishError } from '../../../shared/utils/publish'

describe('groupErrors', () => {
  it('T-HU034-04 3 errors in 2 sections give 2 groups, in the order they appear', () => {
    const errors: PublishError[] = [
      { sectionCode: 'DAT', questionCode: 'DAT_014', field: 'dependsOn.questionCode', code: 'unknown_question' },
      { sectionCode: 'NUT', code: 'missing_section' },
      { sectionCode: 'DAT', questionCode: 'DAT_001', field: 'conversationalHint', code: 'hint_not_approved' },
    ]

    const groups = groupErrors(errors)

    expect(Object.keys(groups)).toEqual(['DAT', 'NUT'])
    expect(groups.DAT!.map(error => error.questionCode)).toEqual(['DAT_014', 'DAT_001'])
    expect(groups.NUT).toEqual([{ sectionCode: 'NUT', code: 'missing_section' }])
  })

  it('RF-02 errors of the whole test go in the group with an empty key', () => {
    expect(groupErrors([{ code: 'no_sections' }])).toEqual({ '': [{ code: 'no_sections' }] })
    expect(groupErrors([])).toEqual({})
  })
})
