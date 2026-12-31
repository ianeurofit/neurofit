import { execFileSync, spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import type { TestProject } from 'vitest/node'
import { startFakeGoogle } from './fakeGoogle'
import { createUser, PASSWORD, rest, supabaseEnv } from './supabase'
import type { SupabaseEnv } from './supabase'

// HU037: once per run — the Test 1 published in a clean database, the app built and running,
// and the stand-in for Google.

declare module 'vitest' {
  export interface ProvidedContext { app: string, google: string, testId: string }
}

const PORT = 3217

async function seed(env: SupabaseEnv, vars: NodeJS.ProcessEnv): Promise<string> {
  const published = () => rest<Array<{ id: string }>>(env, '/rest/v1/tests?select=id&code=eq.TEST_1&status=eq.published')
  const found = (await published())[0]
  if (found) return found.id

  execFileSync('pnpm', ['seed:test-1'], { env: vars, stdio: 'inherit' })
  const draft = (await rest<Array<{ id: string }>>(env, '/rest/v1/tests?select=id&code=eq.TEST_1&status=eq.draft'))[0]!
  const boss = await createUser(env, 'superuser')
  const session = await rest<{ access_token: string }>(env, '/auth/v1/token?grant_type=password', {
    method: 'POST', body: JSON.stringify({ email: boss.email, password: PASSWORD }),
  })
  await rest(env, '/rest/v1/rpc/publish_test', { method: 'POST', token: session.access_token, body: JSON.stringify({ test: draft.id }) })

  const document = JSON.parse(readFileSync('docs/modelo-test-1.json', 'utf8'))
  await rest(env, '/rest/v1/scoring_models', {
    method: 'POST',
    body: JSON.stringify({ test_code: 'TEST_1', document, version: document.model_version, status: 'published', published_at: new Date().toISOString() }),
  })
  return draft.id
}

async function waitFor(url: string) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await fetch(url).then(response => response.ok).catch(() => false)) return
    await new Promise(resolve => setTimeout(resolve, 300))
  }
  throw new Error(`The app did not answer at ${url}.`)
}

export default async function setup(project: TestProject) {
  const env = supabaseEnv()
  const google = await startFakeGoogle()
  const vars: NodeJS.ProcessEnv = {
    ...process.env,
    NUXT_PUBLIC_SUPABASE_URL: env.url,
    NUXT_PUBLIC_SUPABASE_KEY: env.key,
    NUXT_SUPABASE_SECRET_KEY: env.secret,
    NEUROFIT_E2E_BUILD: '1',
    NITRO_PRESET: 'node-server',
  }
  delete vars.NODE_ENV
  delete vars.VITEST

  const testId = await seed(env, vars)
  await rest(env, '/rest/v1/ai_settings?on_conflict=id', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ provider: 'google', model: 'e2e-model', region: 'global', retention_days: 30, active: true }),
  }).catch(async () => {
    await rest(env, '/rest/v1/ai_settings?provider=not.is.null', { method: 'PATCH', body: JSON.stringify({ provider: 'google', model: 'e2e-model', active: true }) })
  })

  if (!process.env.E2E_SKIP_BUILD) execFileSync('pnpm', ['exec', 'nuxt', 'build'], { env: vars, stdio: 'inherit' })
  const app = `http://127.0.0.1:${PORT}`
  const server = spawn('node', ['.output-e2e/server/index.mjs'], {
    env: { ...vars, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(PORT), NEUROFIT_AI_BASE_URL: google.url, GEMINI_API_KEY: 'e2e-stand-in' },
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  await waitFor(`${app}/login`)

  project.provide('app', app)
  project.provide('google', google.url)
  project.provide('testId', testId)

  return async () => {
    server.kill()
    await google.close()
  }
}
