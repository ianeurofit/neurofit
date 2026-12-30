import { describe, expect, it } from 'vitest'
import { crisisResources } from '../../../shared/utils/safety'

describe('crisisResources', () => {
  it('T-HU019-03 gives the lines of Colombia, the national one included', () => {
    const phones = crisisResources('CO', 'es').map(resource => resource.phone)

    expect(phones).toEqual(['123', '106', '604 444 44 48', '604 540 7180'])
  })

  it('T-HU019-03 in English, and for a country without its own list', () => {
    expect(crisisResources('CO', 'en')[0]!.name).toBe('Emergencies')
    expect(crisisResources('XX', 'es')).toEqual(crisisResources('CO', 'es'))
  })
})
