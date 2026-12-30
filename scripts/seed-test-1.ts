import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseTestMarkdown, previewImport, runImport, toImportPayload } from '../shared/utils/importer'
import type { ExistingQuestion, ImportPreview, UpsertPlan } from '../shared/utils/importer'
import { scaleFromRows } from '../shared/utils/scales'
import { TEST_1_CODE, TEST_1_SECTION_CODES, TEST_1_TITLE } from '../shared/utils/test1'
import { parseHintsMarkdown } from '../shared/utils/hints'
import type { HintParseError } from '../shared/utils/hints'
import type { Condition, ConversationalHint, HintStatus, QuestionOption, Scale, ScaleOption } from '../shared/types/assessment'

/**
 * HU030: loads the Test 1 from docs/test-1.md into Supabase with the HU008 importer.
 *
 *   pnpm seed:test-1 [path/to/test-1.md] [path/to/test-1-hints.md]
 *
 * It reads NUXT_PUBLIC_SUPABASE_URL and NUXT_SUPABASE_SECRET_KEY from the environment (or from
 * .env when they are not set). It creates TEST_1 as a draft the first time and, on later runs,
 * updates that draft only where the file changed. A TEST_1 that is no longer a draft is left
 * alone: it needs a new version (HU007).
 *
 * HU033: then it loads the conversational hints of docs/test-1-hints.md (when the file exists),
 * only those that changed, with the review state the document gives them.
 */

export type ImportPayload = ReturnType<typeof toImportPayload>

/** HU033: a hint as `questions` stores it. */
export interface StoredHint { code: string, conversational_hint: ConversationalHint | null, hint_status: HintStatus }

export interface SeedClient {
  loadScales: () => Promise<Scale[]>
  findTests: (code: string) => Promise<Array<{ id: string, status: 'draft' | 'published' | 'archived', version: number }>>
  createTest: (test: { code: string, title: typeof TEST_1_TITLE }) => Promise<string>
  loadExisting: (testId: string) => Promise<{ sections: Array<{ code: string, title: string }>, questions: ExistingQuestion[] }>
  importTest: (testId: string, payload: ImportPayload) => Promise<void>
  loadHints: (testId: string) => Promise<StoredHint[]>
  /** Returns how many questions changed. */
  importHints: (testId: string, hints: StoredHint[]) => Promise<number>
}

export interface SeedResult {
  ok: boolean
  testId: string | null
  created: boolean
  preview: ImportPreview
  summary: ReturnType<typeof summarize> | null
  /** HU033: hints loaded, already as the file says, and problems of the hints file. */
  hints?: { updated: number, unchanged: number, errors: HintParseError[] }
}

function summarize(plan: UpsertPlan) {
  return {
    sections: { create: plan.sections.create.length, update: plan.sections.update.length, unchanged: plan.sections.unchanged.length },
    questions: {
      create: plan.questions.create.length,
      update: plan.questions.update.length,
      unchanged: plan.questions.unchanged.length,
      untouched: plan.questions.untouched.length,
    },
  }
}

export async function seedTest1(mdPath: string, client: SeedClient, hintsPath?: string): Promise<SeedResult> {
  const parsed = parseTestMarkdown(readFileSync(mdPath, 'utf8'), {
    scales: await client.loadScales(),
    sectionCodes: TEST_1_SECTION_CODES,
  })

  // CA-04: a file with errors reports its rejected rows and nothing is created.
  const preview = previewImport(parsed)
  if (preview.errors.length) return { ok: false, testId: null, created: false, preview, summary: null }

  const tests = await client.findTests(TEST_1_CODE)
  const draft = tests.find(test => test.status === 'draft')
  if (!draft && tests.length) throw new Error('new_version_required: TEST_1 is not a draft; create a new version first (HU007).')

  const testId = draft?.id ?? await client.createTest({ code: TEST_1_CODE, title: TEST_1_TITLE })
  const existing = draft ? await client.loadExisting(testId) : { sections: [], questions: [] }

  // RF-04: the HU008 upsert by code, so a second run with the same file writes nothing.
  const result = await runImport(parsed, existing, plan => client.importTest(testId, toImportPayload(plan, parsed.test)))

  return {
    ok: result.ok,
    testId,
    created: !draft,
    preview: result.preview,
    summary: result.plan && summarize(result.plan),
    ...(hintsPath ? { hints: await seedHints(hintsPath, testId, client) } : {}),
  }
}

const sameJson = (a: unknown, b: unknown) => stableJson(a) === stableJson(b)

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${key}:${stableJson((value as Record<string, unknown>)[key])}`).join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

/** HU033: loads the hints that differ from the stored ones; codes not in the test are reported. */
async function seedHints(hintsPath: string, testId: string, client: SeedClient) {
  const { hints, errors } = parseHintsMarkdown(readFileSync(hintsPath, 'utf8'))
  const stored = new Map((await client.loadHints(testId)).map(hint => [hint.code, hint]))

  const unknown = hints.filter(hint => !stored.has(hint.code))
  const known = hints.filter(hint => stored.has(hint.code))
  const changed = known
    .filter(hint => !sameJson(hint.hint, stored.get(hint.code)!.conversational_hint) || hint.status !== stored.get(hint.code)!.hint_status)
    .map(hint => ({ code: hint.code, conversational_hint: hint.hint, hint_status: hint.status }))

  const updated = changed.length ? await client.importHints(testId, changed) : 0

  return {
    updated,
    unchanged: known.length - changed.length,
    errors: [...errors, ...unknown.map(hint => ({ line: hint.line, code: 'unknown_question', questionCode: hint.code }))],
  }
}

// --- Supabase REST client (service key: the seed runs outside any user session) -------------

interface QuestionRow {
  id: string
  code: string
  section_id: string
  position: number
  doc_ref: string | null
  prompt: { es: string }
  type: ExistingQuestion['type']
  config: Record<string, unknown>
  required: boolean
  direction: ExistingQuestion['direction']
  is_draft_content: boolean
  depends_on: Condition | null
  options: Array<{ value: string, label: QuestionOption['label'], score: number | string | null, position: number, is_exclusive: boolean }>
}

export function restClient(url: string, key: string): SeedClient {
  const headers: Record<string, string> = { 'apikey': key, 'Content-Type': 'application/json' }
  // Legacy JWT keys also go as a bearer token; the newer `sb_secret_` keys only as `apikey`.
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`

  async function rest<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...headers, ...init.headers } })
    const text = await response.text()
    if (!response.ok) throw new Error(`Supabase ${response.status} on ${path.split('?')[0]}: ${text}`)
    return (text ? JSON.parse(text) : null) as T
  }

  return {
    async loadScales() {
      const rows = await rest<Array<{ code: string, name: unknown, options: ScaleOption[] }>>(
        'scales?select=code,name,options:scale_options(value,label,score,position)')
      return rows.map(row => scaleFromRows(row, row.options))
    },
    findTests: code => rest(`tests?select=id,status,version&code=eq.${encodeURIComponent(code)}`),
    async createTest(test) {
      const [row] = await rest<Array<{ id: string }>>('tests?select=id', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ code: test.code, title: test.title, status: 'draft', version: 1 }),
      })
      return row!.id
    },
    async loadExisting(testId) {
      const [sections, questions] = await Promise.all([
        rest<Array<{ id: string, code: string, title: { es: string } }>>(`test_sections?select=id,code,title&test_id=eq.${testId}`),
        rest<QuestionRow[]>(`questions?test_id=eq.${testId}&select=id,code,section_id,position,doc_ref,prompt,type,config,required,direction,is_draft_content,depends_on,options:question_options(value,label,score,position,is_exclusive)`),
      ])
      const sectionCode = new Map(sections.map(section => [section.id, section.code]))

      return {
        sections: sections.map(section => ({ code: section.code, title: section.title.es })),
        questions: questions.map(row => ({
          id: row.id,
          code: row.code,
          sectionCode: sectionCode.get(row.section_id) ?? '',
          position: row.position,
          docRef: row.doc_ref,
          prompt: row.prompt.es,
          type: row.type,
          config: row.config,
          options: [...row.options].sort((a, b) => a.position - b.position).map(option => ({
            value: option.value,
            label: option.label,
            score: option.score === null ? null : Number(option.score),
            isExclusive: option.is_exclusive,
          })),
          required: row.required,
          direction: row.direction,
          isDraftContent: row.is_draft_content,
          dependsOn: row.depends_on,
        })),
      }
    },
    async importTest(testId, payload) {
      await rest('rpc/import_test', { method: 'POST', body: JSON.stringify({ test: testId, ...payload }) })
    },
    loadHints: testId => rest(`questions?select=code,conversational_hint,hint_status&test_id=eq.${testId}`),
    importHints: (testId, hints) => rest<number>('rpc/import_hints', { method: 'POST', body: JSON.stringify({ test: testId, hints }) }),
  }
}

// --- CLI ------------------------------------------------------------------------------------

async function main() {
  if ((!process.env.NUXT_PUBLIC_SUPABASE_URL || !process.env.NUXT_SUPABASE_SECRET_KEY) && existsSync('.env')) process.loadEnvFile('.env')

  const url = process.env.NUXT_PUBLIC_SUPABASE_URL
  const key = process.env.NUXT_SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error('Set NUXT_PUBLIC_SUPABASE_URL and NUXT_SUPABASE_SECRET_KEY.')

  const mdPath = resolve(process.argv[2] ?? 'docs/test-1.md')
  const hintsPath = resolve(process.argv[3] ?? 'docs/test-1-hints.md')
  console.log(`Loading ${mdPath} into ${new URL(url).host} …`)

  const result = await seedTest1(mdPath, restClient(url, key), existsSync(hintsPath) ? hintsPath : undefined)
  const { preview } = result

  console.log(`Sections: ${preview.sections.map(section => `${section.code} ${section.count}`).join(' · ')}`)
  console.log(`Questions: ${preview.total} · by type: ${Object.entries(preview.byType).map(([type, count]) => `${type} ${count}`).join(' · ')}`)

  if (!result.ok) {
    console.error(`Rejected rows (${preview.errors.length}); nothing was written:`)
    for (const error of preview.errors) console.error(`  line ${error.line} ${error.questionCode ?? ''} ${error.code}${error.field ? ` (${error.field})` : ''}`)
    process.exitCode = 1
    return
  }

  const { sections, questions } = result.summary!
  console.log(`${result.created ? 'Created' : 'Updated'} TEST_1 draft ${result.testId}`)
  console.log(`Sections: ${sections.create} new · ${sections.update} changed · ${sections.unchanged} unchanged`)
  console.log(`Questions: ${questions.create} new · ${questions.update} changed · ${questions.unchanged} unchanged · ${questions.untouched} not in the file`)

  if (result.hints) {
    console.log(`Hints: ${result.hints.updated} loaded · ${result.hints.unchanged} unchanged`)
    for (const error of result.hints.errors) console.error(`  hints line ${error.line} ${error.questionCode ?? ''} ${error.code}`)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
