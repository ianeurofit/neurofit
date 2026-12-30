import { describe, expect, it } from 'vitest'
import { sortFindings } from '../../../shared/utils/findings'

describe('sortFindings', () => {
  it('T-HU020-05 puts the alerts first, then the findings, highest level first', () => {
    const sorted = sortFindings(
      [{ domain: 'MEM', level: 'green', score: 5, evidence: [] }, { domain: 'ATT', level: 'red', score: 90, evidence: [] }],
      [{ code: 'LOW', level: 'yellow', message: { es: 'a' } }, { code: 'HIGH', level: 'orange', message: { es: 'b' } }],
    )

    expect(sorted.map(item => (item.kind === 'alert' ? item.alert.code : item.finding.domain))).toEqual(['HIGH', 'LOW', 'ATT', 'MEM'])
  })
})
