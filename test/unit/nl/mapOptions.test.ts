import { describe, expect, it } from 'vitest'
import { mapOptions } from '../../../shared/utils/nlMapping'

const option = (value: string, es: string) => ({ value, label: { es }, score: null, isExclusive: value === 'ninguna' })
const activities = [option('walk', 'Caminar'), option('swim', 'Nadar'), option('run', 'Correr')]

describe('mapOptions', () => {
  it('T-HU017-04 keeps what it knows and the rest as other', () => {
    expect(mapOptions('camino y nado, y hago tai chi', activities, 'es')).toEqual({ values: ['walk', 'swim'], other: 'tai chi' })
  })

  it('T-HU017-04 does not mark what is denied', () => {
    expect(mapOptions('camino, pero no nado', activities, 'es')).toEqual({ values: ['walk'] })
  })

  it('T-HU017-04 matches the label of the option', () => {
    const conditions = [option('hipertension', 'Hipertensión'), option('apnea_del_sueno', 'Apnea del sueño'), option('yoga_pilates', 'Yoga/Pilates')]

    expect(mapOptions('tengo hipertension y apnea del sueño', conditions, 'es').values).toEqual(['hipertension', 'apnea_del_sueno'])
    expect(mapOptions('hago pilates', conditions, 'es').values).toEqual(['yoga_pilates'])
  })
})
