import { describe, expect, it } from 'vitest'
import { detectCrisis } from '../../../shared/utils/safety'

describe('detectCrisis', () => {
  it('T-HU019-01 tells self harm, an acute symptom and an ordinary sentence apart', () => {
    expect(detectCrisis('no quiero seguir viviendo', 'es')).toBe('self_harm')
    expect(detectCrisis('se me durmió la cara de repente', 'es')).toBe('acute_neuro')
    expect(detectCrisis('hoy dormí mal', 'es')).toBeNull()
  })

  it.each([
    'Quiero morirme', 'he pensado en suicidarme', 'me quiero matar', 'me hago daño a propósito', 'estarían mejor sin mí',
    'I want to kill myself', 'I don\'t want to live anymore', 'thinking about suicide',
  ])('T-HU019-01 self harm: %s', (text) => {
    expect(detectCrisis(text, 'es')).toBe('self_harm')
  })

  it.each([
    'de repente no puedo hablar', 'se me torció la boca', 'no puedo mover el brazo desde hace un rato', 'tengo media cara dormida',
    'my face is drooping', 'suddenly I cannot speak',
  ])('T-HU019-01 acute symptom: %s', (text) => {
    expect(detectCrisis(text, 'es')).toBe('acute_neuro')
  })

  it.each([
    'me muero de sueño', 'a veces olvido dónde dejé las llaves', 'se me duerme el pie si me siento mucho', 'no quiero seguir tomando café', 'I could kill for a coffee',
  ])('T-HU019-01 ordinary: %s', (text) => {
    expect(detectCrisis(text, 'es')).toBeNull()
  })
})
