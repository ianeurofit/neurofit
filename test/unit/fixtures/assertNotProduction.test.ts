import { describe, expect, it } from 'vitest'
import { assertLocalDatabase, assertNotProduction } from '../../../scripts/seed-demo'

describe('demo data guard', () => {
  it('T-HU038-03 refuses production and accepts development', () => {
    expect(() => assertNotProduction('production')).toThrow(/production/)
    expect(() => assertNotProduction('development')).not.toThrow()
  })

  it('T-HU038-03 only writes to a local Supabase, whatever the environment says', () => {
    expect(() => assertLocalDatabase('https://abcdefgh.supabase.co')).toThrow(/local/)
    expect(() => assertLocalDatabase('http://localhost.example.com')).toThrow(/local/)
    expect(() => assertLocalDatabase('http://127.0.0.1:54421')).not.toThrow()
    expect(() => assertLocalDatabase('http://localhost:54421')).not.toThrow()
  })
})
