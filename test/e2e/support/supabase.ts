// HU037: the Supabase of the run, through its REST and auth APIs.

export interface SupabaseEnv { url: string, key: string, secret: string }

export function supabaseEnv(env = process.env): SupabaseEnv {
  const { E2E_SUPABASE_URL: url, E2E_SUPABASE_KEY: key, E2E_SUPABASE_SECRET: secret } = env
  if (!url || !key || !secret) throw new Error('Set E2E_SUPABASE_URL, E2E_SUPABASE_KEY and E2E_SUPABASE_SECRET (or run scripts/e2e-local.sh).')
  const { hostname, port } = new URL(url)
  if (!['127.0.0.1', 'localhost'].includes(hostname)) throw new Error(`The end-to-end run only writes to a local Supabase, not to ${hostname}.`)
  // The run creates patients and publishes a test: never on the working database.
  if (!env.CI && port === '54421') throw new Error('That is the working database. Run scripts/e2e-local.sh instead.')
  return { url, key, secret }
}

export async function rest<T = unknown>(env: SupabaseEnv, path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const response = await fetch(`${env.url}${path}`, {
    ...init,
    headers: {
      'apikey': init.token ? env.key : env.secret,
      'authorization': `Bearer ${init.token ?? env.secret}`,
      'content-type': 'application/json',
      'prefer': 'return=representation',
      ...init.headers,
    },
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`${init.method ?? 'GET'} ${path} → ${response.status} ${text}`)
  return (text ? JSON.parse(text) : null) as T
}

export const PASSWORD = 'e2e-Password-1!'

export async function createUser(env: SupabaseEnv, role: 'user' | 'evaluator' | 'superuser') {
  const email = `${role}-${crypto.randomUUID()}@e2e.neurofit.test`
  const created = await rest<{ id: string }>(env, '/auth/v1/admin/users', {
    method: 'POST', body: JSON.stringify({ email, password: PASSWORD, email_confirm: true }),
  })
  if (role !== 'user') await rest(env, `/rest/v1/profiles?id=eq.${created.id}`, { method: 'PATCH', body: JSON.stringify({ role }) })
  return { id: created.id, email }
}
