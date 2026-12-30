import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { computeScore } from '../shared/utils/score'
import { TEST_1_CODE } from '../shared/utils/test1'
import type { AnswerValue } from '../shared/types/assessment'

/**
 * HU038: loads the example profiles (docs/modelo-test-1.json) as demo patients.
 *
 *   pnpm seed:demo
 *
 * Only for a local Supabase: it refuses to run with NUXT_PUBLIC_ENV=production or against a
 * remote URL. It needs TEST_1 published (pnpm seed:test-1, then publish it in the dashboard).
 */

/** CA-03: demo data never goes to production. */
export function assertNotProduction(env: string | undefined): void {
  if (env === 'production') throw new Error('seed:demo does not run in production (NUXT_PUBLIC_ENV=production).')
}

/** CA-03: a local .env can point to production without saying so, so the host decides too. */
export function assertLocalDatabase(url: string): void {
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname)) {
    throw new Error(`seed:demo only writes to a local Supabase, not to ${new URL(url).host}.`)
  }
}

export interface DemoAnswerRow {
  question_id: string
  value: { v: AnswerValue }
  state: 'answered'
  score: number | null
  source: 'form'
}

export interface DemoClient {
  /** The published TEST_1: its id, the current consent version and question ids by code. */
  loadTest: () => Promise<{ testId: string, consentVersion: string, questions: Map<string, string> }>
  findPatient: (email: string) => Promise<string | null>
  createPatient: (email: string, name: string) => Promise<string>
  /** Accepts the consent and opens an assessment in progress; returns its id. */
  createAssessment: (patientId: string, testId: string, consentVersion: string) => Promise<string>
  saveAnswers: (assessmentId: string, rows: DemoAnswerRow[]) => Promise<void>
  completeAssessment: (assessmentId: string) => Promise<void>
}

export async function seedDemo(client: DemoClient): Promise<{ created: number, skipped: number }> {
  // Imported here so the guards can be used without reading the model document.
  const { profileQuestions, profiles } = await import('../test/fixtures/profiles')
  const { testId, consentVersion, questions } = await client.loadTest()
  const byCode = new Map(profileQuestions.map(question => [question.code, question]))
  let created = 0
  let skipped = 0

  for (const profile of profiles) {
    const email = `${profile.id}@demo.neurofit.test`
    if (await client.findPatient(email)) {
      skipped++
      continue
    }

    const patientId = await client.createPatient(email, `Demo · ${profile.name}`)
    const assessmentId = await client.createAssessment(patientId, testId, consentVersion)
    await client.saveAnswers(assessmentId, profile.answers.map((answer) => {
      const questionId = questions.get(answer.questionCode)
      if (!questionId) throw new Error(`TEST_1 has no question ${answer.questionCode}: run pnpm seed:test-1.`)
      return {
        question_id: questionId,
        value: { v: answer.value! },
        state: 'answered',
        score: computeScore(byCode.get(answer.questionCode)!, answer.value),
        source: 'form',
      }
    }))
    // An abandoned test stays in progress: it has no overall result.
    if (profile.expected.overall !== null) await client.completeAssessment(assessmentId)
    created++
  }

  return { created, skipped }
}

// --- Supabase REST client (service key, local database only) ---------------------------------

export function restClient(url: string, key: string): DemoClient {
  assertLocalDatabase(url)
  const headers: Record<string, string> = { 'apikey': key, 'Content-Type': 'application/json' }
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`

  async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const response = await fetch(`${url}/${path}`, {
      method,
      headers: { ...headers, Prefer: 'return=representation' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await response.text()
    if (!response.ok) throw new Error(`Supabase ${response.status} on ${path.split('?')[0]}: ${text}`)
    return (text ? JSON.parse(text) : null) as T
  }

  return {
    async loadTest() {
      const [test] = await call<Array<{ id: string }>>(`rest/v1/tests?select=id&code=eq.${TEST_1_CODE}&status=eq.published`)
      if (!test) throw new Error('TEST_1 is not published: run pnpm seed:test-1 and publish it first.')
      const [consent] = await call<Array<{ version: string }>>('rest/v1/consent_versions?select=version&order=published_at.desc&limit=1')
      const questions = await call<Array<{ id: string, code: string }>>(`rest/v1/questions?select=id,code&test_id=eq.${test.id}`)
      return { testId: test.id, consentVersion: consent!.version, questions: new Map(questions.map(row => [row.code, row.id])) }
    },
    async findPatient(email) {
      const [row] = await call<Array<{ id: string }>>(`rest/v1/profiles?select=id&email=eq.${encodeURIComponent(email)}`)
      return row?.id ?? null
    },
    async createPatient(email, name) {
      const user = await call<{ id: string }>('auth/v1/admin/users', 'POST', {
        email, password: randomUUID(), email_confirm: true, user_metadata: { full_name: name },
      })
      return user.id
    },
    async createAssessment(patientId, testId, consentVersion) {
      const [consent] = await call<Array<{ id: string }>>('rest/v1/consents', 'POST', { patient_id: patientId, version: consentVersion })
      // test_version is set by the database from the published test.
      const [assessment] = await call<Array<{ id: string }>>('rest/v1/assessments', 'POST', {
        patient_id: patientId, test_id: testId, test_version: 1, consent_id: consent!.id, status: 'in_progress',
      })
      return assessment!.id
    },
    async saveAnswers(assessmentId, rows) {
      await call('rest/v1/answers', 'POST', rows.map(row => ({ ...row, assessment_id: assessmentId })))
    },
    async completeAssessment(assessmentId) {
      await call(`rest/v1/assessments?id=eq.${assessmentId}`, 'PATCH', { status: 'completed' })
    },
  }
}

async function main() {
  if ((!process.env.NUXT_PUBLIC_SUPABASE_URL || !process.env.NUXT_SUPABASE_SECRET_KEY) && existsSync('.env')) process.loadEnvFile('.env')
  assertNotProduction(process.env.NUXT_PUBLIC_ENV)

  const url = process.env.NUXT_PUBLIC_SUPABASE_URL
  const key = process.env.NUXT_SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error('Set NUXT_PUBLIC_SUPABASE_URL and NUXT_SUPABASE_SECRET_KEY.')

  const { created, skipped } = await seedDemo(restClient(url, key))
  console.log(`Demo profiles: ${created} created · ${skipped} already there`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
