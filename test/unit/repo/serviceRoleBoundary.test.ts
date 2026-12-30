import { describe, expect, it } from 'vitest'
import { listFiles, read, usesServiceRole } from '../architecture/rules'

/** HU014 RF-06 / CA-05: the service role never reaches the client. */
describe('repo: service role only on the server', () => {
  it('T-HU014-07 no file of app/ uses serverSupabaseServiceRole', () => {
    const files = listFiles('app')

    expect(files.length).toBeGreaterThan(0)
    expect(files.filter(file => usesServiceRole(read(file)))).toEqual([])
  })

  it('T-HU014-07 shared/ neither, since the client bundles it too', () => {
    expect(listFiles('shared').filter(file => usesServiceRole(read(file)))).toEqual([])
  })
})
