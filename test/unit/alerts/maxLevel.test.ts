import { describe, expect, it } from 'vitest'
import { maxLevel } from '../../../shared/utils/alerts'
import type { Alert } from '../../../shared/types/assessment'

const alert = (level: Alert['level']): Alert => ({ code: level.toUpperCase(), level, message: { es: level } })

describe('maxLevel', () => {
  it('T-HU036-03 yellow and orange alerts give orange', () => {
    expect(maxLevel([alert('yellow'), alert('orange')])).toBe('orange')
    expect(maxLevel([alert('orange'), alert('yellow')])).toBe('orange')
  })

  it('RF-03 red is the highest level and no alert is green', () => {
    expect(maxLevel([alert('orange'), alert('red'), alert('yellow')])).toBe('red')
    expect(maxLevel([])).toBe('green')
  })
})
