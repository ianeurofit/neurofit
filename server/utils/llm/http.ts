import { LlmError } from './types'

// What the adapters without SDK share: the request, its errors and the event stream.

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>
export interface HttpConfig { apiKey: string, model: string, region: string, provider: string, baseUrl: string }

const CODES: Record<number, string> = { 400: 'bad_request', 401: 'invalid_key', 402: 'bad_request', 403: 'forbidden', 404: 'unknown_model', 422: 'bad_request', 429: 'rate_limited' }

export async function request(fetcher: Fetcher, url: string, apiKey: string, init: RequestInit = {}): Promise<Response> {
  let response: Response
  try {
    response = await fetcher(url, { ...init, headers: { 'authorization': `Bearer ${apiKey}`, 'content-type': 'application/json' } })
  }
  catch {
    throw new LlmError('unreachable')
  }
  if (!response.ok) throw new LlmError(CODES[response.status] ?? 'provider_error')
  return response
}

/** The `data:` lines of a server-sent event stream, parsed. */
export async function* events(response: Response): AsyncGenerator<Record<string, unknown>> {
  const decoder = new TextDecoder()
  let pending = ''
  for await (const bytes of response.body as unknown as AsyncIterable<Uint8Array>) {
    pending += decoder.decode(bytes, { stream: true })
    const lines = pending.split('\n')
    pending = lines.pop()!
    for (const line of lines) {
      const data = line.startsWith('data:') ? line.slice(5).trim() : ''
      if (data && data !== '[DONE]') yield JSON.parse(data)
    }
  }
}

/** Arguments arrive as text; what does not parse is left for the validator of the tool to reject. */
export function parseArguments(text: string): unknown {
  try {
    return JSON.parse(text || '{}')
  }
  catch {
    return text
  }
}
