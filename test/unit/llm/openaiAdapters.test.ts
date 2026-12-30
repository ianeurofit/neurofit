import { describe, expect, it, vi } from 'vitest'
import { createChatCompletionsClient } from '../../../server/utils/llm/chatCompletions'
import { createResponsesClient } from '../../../server/utils/llm/responses'
import { collectReply } from '../../../server/utils/llm/types'
import type { LlmMessage } from '../../../server/utils/llm/types'

const config = { apiKey: 'sk-test', model: 'm', region: 'global', provider: 'deepseek', baseUrl: 'https://example.test/v1' }
const tools = [{ name: 'save_answer', description: 'd', parameters: { type: 'object' } }]
const messages: LlmMessage[] = [{ role: 'system', content: 'Sé cálido' }, { role: 'user', content: 'Duermo 5 horas' }]

/** An SSE response, split in awkward places. */
function sse(events: unknown[]) {
  const text = `: ping\n\n${events.map(event => `data: ${JSON.stringify(event)}\n\n`).join('')}data: [DONE]\n\n`
  return vi.fn(async (_url: string, _init: RequestInit) => new Response(new ReadableStream({
    start(controller) {
      for (let i = 0; i < text.length; i += 7) controller.enqueue(new TextEncoder().encode(text.slice(i, i + 7)))
      controller.close()
    },
  })))
}
const body = (fetcher: ReturnType<typeof sse>) => JSON.parse(fetcher.mock.calls[0]![1].body as string)

describe('Chat Completions adapter', () => {
  const chunks = [
    { choices: [{ delta: { role: 'assistant', reasoning_content: 'pien' } }] },
    { choices: [{ delta: { reasoning_content: 'so', content: 'Ano' } }] },
    { choices: [{ delta: { content: 'tado', tool_calls: [{ index: 0, id: 'c1', type: 'function', function: { name: 'save_answer', arguments: '{"va' }, extra_content: { sig: 'x' } }] } }] },
    { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: 'lue":5}' } }] } }] },
    { choices: [{ delta: {}, finish_reason: 'tool_calls' }] },
  ]

  it('joins the pieces and keeps what has to be sent back', async () => {
    const fetcher = sse(chunks)
    const reply = await collectReply(createChatCompletionsClient(config, fetcher).stream({ messages, tools }))

    expect(reply).toMatchObject({ text: 'Anotado', stopReason: 'tool_calls', toolCalls: [{ id: 'c1', name: 'save_answer', arguments: { value: 5 } }] })
    expect(fetcher.mock.calls[0]![0]).toBe('https://example.test/v1/chat/completions')
    expect(body(fetcher)).toMatchObject({ model: 'm', stream: true, tools: [{ type: 'function', function: { name: 'save_answer' } }] })

    const next = sse([{ choices: [{ delta: { content: 'ok' }, finish_reason: 'stop' }] }])
    await collectReply(createChatCompletionsClient(config, next).stream({ messages: [...messages, { role: 'assistant', content: reply.text, toolCalls: reply.toolCalls, replay: reply.replay }, { role: 'tool', toolCallId: 'c1', content: 'ok' }] }))
    expect(body(next).messages[2]).toMatchObject({ role: 'assistant', reasoning_content: 'pienso', tool_calls: [{ id: 'c1', extra_content: { sig: 'x' }, function: { arguments: '{"value":5}' } }] })
    expect(body(next).messages[3]).toEqual({ role: 'tool', tool_call_id: 'c1', content: 'ok' })
  })

  it('drops the calls of a cut turn and reports failures by code', async () => {
    const cut = await collectReply(createChatCompletionsClient(config, sse([chunks[2], { choices: [{ delta: {}, finish_reason: 'length' }] }])).stream({ messages }))
    expect(cut).toMatchObject({ toolCalls: [], stopReason: 'length' })

    const denied = vi.fn(async () => new Response('{}', { status: 401 }))
    await expect(collectReply(createChatCompletionsClient(config, denied).stream({ messages }))).rejects.toThrow('invalid_key')
    await expect(collectReply(createChatCompletionsClient(config, sse([chunks[0]])).stream({ messages }))).rejects.toThrow('provider_error')
  })
})

describe('Responses adapter', () => {
  const output = [{ type: 'reasoning', encrypted_content: 'z' }, { type: 'function_call', call_id: 'c1', name: 'save_answer', arguments: '{"value":5}' }]

  it('asks without storing, reads the calls and replays the turn', async () => {
    const fetcher = sse([{ type: 'response.output_text.delta', delta: 'Anotado' }, { type: 'response.completed', response: { output } }])
    const reply = await collectReply(createResponsesClient({ ...config, provider: 'openai' }, fetcher).stream({ messages, tools }))

    expect(reply).toMatchObject({ text: 'Anotado', stopReason: 'tool_calls', toolCalls: [{ id: 'c1', name: 'save_answer', arguments: { value: 5 } }] })
    expect(body(fetcher)).toMatchObject({ store: false, instructions: 'Sé cálido', include: ['reasoning.encrypted_content'], tools: [{ type: 'function', name: 'save_answer' }] })

    const next = sse([{ type: 'response.completed', response: { output: [] } }])
    await collectReply(createResponsesClient({ ...config, provider: 'openai' }, next).stream({ messages: [...messages, { role: 'assistant', content: '', replay: reply.replay }, { role: 'tool', toolCallId: 'c1', content: 'ok' }] }))
    expect(body(next).input.slice(1)).toEqual([...output, { type: 'function_call_output', call_id: 'c1', output: 'ok' }])
  })

  it('reports a cut turn without its calls, and a failed one', async () => {
    const cut = await collectReply(createResponsesClient(config, sse([{ type: 'response.incomplete', response: { output, incomplete_details: { reason: 'max_output_tokens' } } }])).stream({ messages }))
    expect(cut).toMatchObject({ toolCalls: [], stopReason: 'length' })
    await expect(collectReply(createResponsesClient(config, sse([{ type: 'response.failed' }])).stream({ messages }))).rejects.toThrow('provider_error')
  })
})
