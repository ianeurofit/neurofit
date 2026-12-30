import { describe, expect, it } from 'vitest'
import { createsTable, listFiles, read } from '../architecture/rules'

/** HU014 RF-03 / CA-02: the schema only changes through versioned migrations. */
describe('repo: tables only in migrations', () => {
  it('T-HU014-04 nothing outside supabase/migrations creates a table', () => {
    const files = ['app', 'server', 'shared', 'scripts', 'supabase']
      .flatMap(dir => listFiles(dir))
      .filter(file => !file.startsWith('supabase/migrations/'))

    expect(files.filter(file => createsTable(read(file)))).toEqual([])
  })

  it('T-HU014-04 the answers tables come from a migration', () => {
    const migrations = listFiles('supabase/migrations', ['.sql']).map(read).join('\n')

    expect(migrations).toMatch(/create table public\.answers\b/)
    expect(migrations).toMatch(/create table public\.answer_history\b/)
  })

  it('RF-03 the types are generated from the database with pnpm db:types', () => {
    const scripts = JSON.parse(read('package.json')).scripts as Record<string, string>

    expect(scripts['db:types']).toMatch(/gen types typescript --local .*> app\/types\/database\.types\.ts/)
    expect(read('app/types/database.types.ts')).toMatch(/answer_history/)
  })
})
