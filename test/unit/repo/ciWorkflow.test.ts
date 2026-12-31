import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const ci = readFileSync('.github/workflows/ci.yml', 'utf8')

describe('CI', () => {
  it('T-HU037-05 runs the tests and the end-to-end suite', () => {
    expect(ci).toMatch(/- run: pnpm test$/m)
    expect(ci).toMatch(/- run: pnpm test:e2e$/m)
    expect(ci).toContain('supabase start')
  })
})
