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

/** HU016 RF-05: of the assistant's code, only the tools reach Supabase with the service role. */
describe('repo: the assistant never holds a database client', () => {
  it('T-HU016-06 no file of server/utils/llm outside tools/ uses the service role', () => {
    const files = listFiles('server/utils/llm')
    const outside = files.filter(file => !file.startsWith('server/utils/llm/tools/'))

    expect(outside.length).toBeGreaterThan(0)
    expect(outside.filter(file => usesServiceRole(read(file)))).toEqual([])
  })

  it('T-HU016-06 and inside tools/, only the repository', () => {
    expect(listFiles('server/utils/llm/tools').filter(file => usesServiceRole(read(file))))
      .toEqual(['server/utils/llm/tools/repo.ts'])
  })
})
