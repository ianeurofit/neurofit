import { collectReply, LlmError } from './types'
import type { LlmClient } from './types'

/** CA-04: one short message, with nothing about any patient. */
export async function testConnection(llm: LlmClient): Promise<{ ok: true } | { ok: false, reason: string }> {
  try {
    await collectReply(llm.stream({ messages: [{ role: 'user', content: 'Responde solo: ok' }], signal: AbortSignal.timeout(30_000) }))
    return { ok: true }
  }
  catch (error) {
    return { ok: false, reason: error instanceof LlmError ? error.code : 'provider_error' }
  }
}
