import { describe, expect, it } from 'vitest'
import { createMockLlm } from '../../../server/utils/llm/mock'
import { testConnection } from '../../../server/utils/llm/testConnection'
import { LlmError } from '../../../server/utils/llm/types'
import type { LlmClient } from '../../../server/utils/llm/types'

describe('test connection', () => {
  it('T-HU045-05 reports an answer and the reason of a failure', async () => {
    const llm = createMockLlm([{ text: 'ok' }])
    const failing: LlmClient = {
      stream: () => {
        throw new LlmError('invalid_key')
      },
    }

    expect(await testConnection(llm)).toEqual({ ok: true })
    expect(await testConnection(failing)).toEqual({ ok: false, reason: 'invalid_key' })
    expect(await testConnection(createMockLlm([]))).toEqual({ ok: false, reason: 'provider_error' })
    expect(llm.requests[0]!.messages).toHaveLength(1)
  })
})
