import { describe, expect, it } from 'vitest'
import { createMockLlm } from '../../../server/utils/llm/mock'
import { collectReply } from '../../../server/utils/llm/types'
import type { LlmEvent, LlmRequest } from '../../../server/utils/llm/types'

const request: LlmRequest = {
  messages: [{ role: 'user', content: 'Duermo unas 5 horas' }],
  tools: [{ name: 'save_answer', description: 'Guarda una respuesta', parameters: { type: 'object' } }],
}
const save = { name: 'save_answer', arguments: { code: 'SLP_001', value: 5 } }

describe('mock LLM', () => {
  it('TK-S3-02 returns the scripted tool calls, one turn per request', async () => {
    const llm = createMockLlm([{ toolCalls: [save] }, { text: 'Gracias por contarlo.' }])

    const first = await collectReply(llm.stream(request))
    const second = await collectReply(llm.stream(request))

    expect(first).toEqual({ text: '', toolCalls: [{ id: 'call_1', ...save }], stopReason: 'tool_calls' })
    expect(second).toEqual({ text: 'Gracias por contarlo.', toolCalls: [], stopReason: 'end' })
  })

  it('streams the text in pieces, the tool calls and the end of the turn', async () => {
    const events: LlmEvent[] = []
    for await (const event of createMockLlm([{ text: 'Hola, ¿cómo estás?', toolCalls: [save] }]).stream(request)) events.push(event)

    expect(events.filter(event => event.type === 'text').length).toBeGreaterThan(1)
    expect(events.at(-2)).toMatchObject({ type: 'tool_call' })
    expect(events.at(-1)).toEqual({ type: 'done', stopReason: 'tool_calls' })
  })

  it('records what it was asked, as it was at that moment', async () => {
    const llm = createMockLlm([{ text: 'a' }])
    const messages = [...request.messages]
    await collectReply(llm.stream({ messages }))
    messages.push({ role: 'assistant', content: 'después' })

    expect(llm.requests).toHaveLength(1)
    expect(llm.requests[0]!.messages).toHaveLength(1)
  })

  it('fails when asked for more turns than the script has', async () => {
    await expect(collectReply(createMockLlm([]).stream(request))).rejects.toThrow('mock_llm_script_exhausted')
  })
})
