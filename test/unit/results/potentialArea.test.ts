import { describe, expect, it } from 'vitest'
import { potentialArea, SAFE_AREA_TEXT } from '../../../shared/utils/findings'

describe('potentialArea', () => {
  it('T-HU020-04 replaces a classification that reads as a diagnosis', () => {
    expect(potentialArea({ domain: 'MEM', text: 'Tienes Alzheimer.' })).toEqual({ domain: 'MEM', text: SAFE_AREA_TEXT })
    expect(potentialArea({ domain: 'MEM', text: 'You have dementia.' }).text).toEqual(SAFE_AREA_TEXT)
  })

  it('keeps a text that only names what worries the person', () => {
    expect(potentialArea({ domain: 'MEM', text: 'Te preocupa olvidar citas.' }).text).toEqual({ es: 'Te preocupa olvidar citas.' })
  })
})
