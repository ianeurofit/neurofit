import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { seedTest1 } from '../../../scripts/seed-test-1'
import type { ImportPayload, SeedClient, StoredHint } from '../../../scripts/seed-test-1'
import type { ExistingQuestion } from '../../../shared/utils/importer'
import { scaleCatalogue } from '../../fixtures/scales'

const TEST_1_MD = fileURLToPath(new URL('../../../docs/test-1.md', import.meta.url))
const TEST_1_HINTS = fileURLToPath(new URL('../../../docs/test-1-hints.md', import.meta.url))

/** An in-memory database with what the seed reads and writes. */
function fakeClient(tests: Array<{ id: string, status: 'draft' | 'published' | 'archived', version: number }> = []) {
  const sections: Array<{ code: string, title: string }> = []
  const questions: ExistingQuestion[] = []
  const calls = { createTest: 0, importTest: 0, importHints: 0 }
  const hints = new Map<string, StoredHint>()

  const client: SeedClient = {
    loadScales: async () => scaleCatalogue,
    findTests: async () => tests,
    createTest: async () => {
      calls.createTest++
      tests.push({ id: 'test-1', status: 'draft', version: 1 })
      return 'test-1'
    },
    loadExisting: async () => ({ sections: [...sections], questions: [...questions] }),
    // Like the database: every question of the test, with its hint or null.
    loadHints: async () => questions.map(question => hints.get(question.code) ?? { code: question.code, conversational_hint: null, hint_status: 'draft' as const }),
    importHints: async (_testId: string, rows: StoredHint[]) => {
      calls.importHints++
      const known = rows.filter(row => questions.some(question => question.code === row.code))
      for (const row of known) hints.set(row.code, row)
      return known.length
    },
    importTest: async (_testId: string, payload: ImportPayload) => {
      calls.importTest++
      sections.push(...payload.sections)
      for (const question of payload.questions) {
        questions.push({
          id: `id-${question.code}`,
          code: question.code,
          sectionCode: question.section_code,
          position: questions.filter(item => item.sectionCode === question.section_code).length + 1,
          docRef: question.doc_ref,
          prompt: question.prompt,
          type: question.type!,
          config: question.config,
          options: question.options.map(option => ({ value: option.value, label: option.label, score: option.score, isExclusive: option.is_exclusive })),
          required: question.required,
          direction: question.direction,
          isDraftContent: question.is_draft_content,
          dependsOn: 'depends_on' in question ? question.depends_on ?? null : null,
        })
      }
    },
  }

  return { client, calls, sections, questions, hints }
}

describe('seedTest1', () => {
  it('HU030 CA-01 creates TEST_1 as a draft with its 13 sections and 124 questions in one write', async () => {
    const db = fakeClient()

    const result = await seedTest1(TEST_1_MD, db.client)

    expect(result.ok).toBe(true)
    expect(result.created).toBe(true)
    expect(db.calls).toMatchObject({ createTest: 1, importTest: 1 })
    expect(db.sections.map(section => section.code))
      .toEqual(['DAT', 'ANT', 'MEM', 'ATT', 'EXEC', 'LANG', 'ORI', 'FUNC', 'EMO', 'SLP', 'PHY', 'NUT', 'SOCCOG'])
    expect(db.questions).toHaveLength(124)
    expect(result.summary).toMatchObject({ sections: { create: 13 }, questions: { create: 124, update: 0, unchanged: 0 } })
  })

  it('HU030 CA-04 a second run reuses the draft and writes nothing', async () => {
    const db = fakeClient()
    await seedTest1(TEST_1_MD, db.client)

    const again = await seedTest1(TEST_1_MD, db.client)

    expect(again.ok).toBe(true)
    expect(again.created).toBe(false)
    expect(db.calls).toMatchObject({ createTest: 1, importTest: 1 })
    expect(again.summary).toMatchObject({ sections: { create: 0, update: 0, unchanged: 13 }, questions: { create: 0, update: 0, unchanged: 124 } })
  })

  it('HU030 CA-04 reports the rejected rows and creates nothing when the file has errors', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'seed-test-1-'))
    const path = join(dir, 'broken.md')
    writeFileSync(path, '## Módulo 1 · Datos (`DAT`)\n\n| ID | Ref | Pregunta | Tipo |\n|---|---|---|---|\n| DAT_001 | — | Edad | XYZ |\n')
    const db = fakeClient()

    const result = await seedTest1(path, db.client)

    expect(result.ok).toBe(false)
    expect(result.preview.errors).toEqual([{ line: 5, questionCode: 'DAT_001', code: 'unsupported_type' }])
    expect(db.calls).toMatchObject({ createTest: 0, importTest: 0 })
  })

  it('HU030 refuses to touch a TEST_1 that is no longer a draft', async () => {
    const db = fakeClient([{ id: 'published', status: 'published', version: 1 }])

    await expect(seedTest1(TEST_1_MD, db.client)).rejects.toThrow('new_version_required')
    expect(db.calls).toMatchObject({ createTest: 0, importTest: 0 })
  })

  it('HU033 loads docs/test-1-hints.md after the questions; a second run sends nothing', async () => {
    const db = fakeClient()

    const first = await seedTest1(TEST_1_MD, db.client, TEST_1_HINTS)
    expect(first.hints).toEqual({ updated: 124, unchanged: 0, errors: [] })
    // TK-S2-X1: psychology approved the document (2026-11-23); every hint loads approved.
    expect(db.hints.get('SUB_003')).toMatchObject({ hint_status: 'approved', conversational_hint: { sensitive: true } })
    expect([...db.hints.values()].every(hint => hint.hint_status === 'approved')).toBe(true)

    const again = await seedTest1(TEST_1_MD, db.client, TEST_1_HINTS)
    expect(again.hints).toEqual({ updated: 0, unchanged: 124, errors: [] })
    expect(db.calls.importHints).toBe(1)
  })

  it('HU033 a hint for a code that is not in the test is reported and the rest still loads', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'seed-hints-'))
    const path = join(dir, 'hints.md')
    writeFileSync(path, '### XYZ_999 · ¿Nada? · SN\n\n- **Estado:** borrador\n- **Sensible:** no\n- **es:** a\n- **en:** b\n')
    const db = fakeClient()

    const result = await seedTest1(TEST_1_MD, db.client, path)

    expect(result.hints).toEqual({ updated: 0, unchanged: 0, errors: [{ line: 1, code: 'unknown_question', questionCode: 'XYZ_999' }] })
  })
})
