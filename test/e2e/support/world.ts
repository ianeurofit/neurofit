import { createServerClient } from '@supabase/ssr'
import { inject } from 'vitest'
import { createUser, PASSWORD, supabaseEnv } from './supabase'

// HU037: people signed in against the running app.

export const env = supabaseEnv()

export interface Person {
  id: string
  cookies: Record<string, string>
  api: <T = Record<string, unknown>>(path: string, init?: { method?: string, body?: unknown, type?: string }) => Promise<{ status: number, data: T }>
}

export async function signUp(role: 'user' | 'evaluator' | 'superuser' = 'user'): Promise<Person> {
  const { id, email } = await createUser(env, role)
  const cookies: Record<string, string> = {}
  const client = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => Object.entries(cookies).map(([name, value]) => ({ name, value })),
      setAll: list => list.forEach(cookie => (cookies[cookie.name] = cookie.value)),
    },
  })
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD })
  if (error) throw error
  // The cookie is written when the client hears of the sign-in.
  await new Promise(resolve => setTimeout(resolve, 100))

  return {
    id,
    cookies,
    async api<T>(path: string, init: { method?: string, body?: unknown, type?: string } = {}) {
      const binary = init.body instanceof Uint8Array
      const response = await fetch(inject('app') + path, {
        method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
        headers: {
          cookie: Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join('; '),
          ...(init.body === undefined ? {} : { 'content-type': init.type ?? 'application/json' }),
        },
        body: init.body === undefined ? undefined : binary ? init.body as Uint8Array<ArrayBuffer> : JSON.stringify(init.body),
      })
      const isJson = response.headers.get('content-type')?.includes('json')
      return { status: response.status, data: (isJson ? await response.json() : await response.arrayBuffer()) as T }
    },
  }
}

/** A patient with the consent in force and an assessment of the Test 1 open. */
export async function startPatient() {
  const patient = await signUp('user')
  const consent = await patient.api<{ version: string }>('/api/consents/current')
  await patient.api('/api/consents', { body: { version: consent.data.version } })
  const created = await patient.api<{ id: string }>('/api/assessments', { body: { testId: inject('testId') } })
  if (!created.data.id) throw new Error(`No assessment: ${created.status} ${JSON.stringify(created.data)}`)
  return { patient, assessmentId: created.data.id }
}
