import { describe, expect, it } from 'vitest'
import { chunks, readAll } from '../../../server/utils/privacy'

describe('export reads', () => {
  it('reads every page and reports a failure', async () => {
    const all = [1, 2, 3, 4, 5]

    expect(await readAll(async (from, to) => ({ data: all.slice(from, to + 1), error: null }), 2)).toEqual(all)
    expect(await readAll(async () => ({ data: null, error: new Error('x') }))).toBeNull()
    expect(chunks(all, 2)).toEqual([[1, 2], [3, 4], [5]])
  })
})
