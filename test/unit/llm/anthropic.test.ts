import { describe, expect, it, vi } from 'vitest'
import { createAnthropicClient } from '../../../server/utils/llm/anthropic'
import { collectReply } from '../../../server/utils/llm/types'
import type { LlmMessage } from '../../../server/utils/llm/types'

const call = { id: 'toolu_1', name: 'save_answer', arguments: { value: 5 } }
const content = [{ type: 'text', text: 'Anotado' }, { type: 'tool_use', id: call.id, name: call.name, input: call.arguments }]

function fakeSdk(stopReason: string, blocks: unknown[] = content) {
  const stream = vi.fn((_params: Record<string, unknown>) => ({
    async* [Symbol.asyncIterator]() {
      yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Anotado' } }
    },
    finalMessage: async () => ({ content: blocks, stop_reason: stopReason }),
  }))
  return { stream, sdk: { beta: { messages: { stream } } } as never }
}

const messages: LlmMessage[] = [
  { role: 'system', content: 'Sé cálido' },
  { role: 'user', content: 'Duermo 5 horas' },
  { role: 'assistant', content: '', toolCalls: [call, { ...call, id: 'toolu_2' }] },
  { role: 'tool', toolCallId: 'toolu_1', content: 'ok' },
  { role: 'tool', toolCallId: 'toolu_2', content: 'ok' },
]
const config = { apiKey: 'k', model: 'claude-opus-5-6', region: 'us' }

describe('Anthropic adapter', () => {
  it('translates the request: system apart, tool results in one turn', async () => {
    const { stream, sdk } = fakeSdk('end_turn', [])
    await collectReply(createAnthropicClient(config, sdk).stream({ messages, tools: [{ name: 'save_answer', description: 'd', parameters: { type: 'object' } }] }))
    const params = stream.mock.calls[0]![0]

    expect(params).toMatchObject({ model: 'claude-opus-5-6', inference_geo: 'us', system: 'Sé cálido', fallbacks: 'default' })
    expect(params.tools).toEqual([{ name: 'save_answer', description: 'd', input_schema: { type: 'object' }, eager_input_streaming: true }])
    expect((params.messages as unknown[]).map(message => (message as { role: string }).role)).toEqual(['user', 'assistant', 'user'])
    expect((params.messages as Array<{ content: unknown[] }>)[2]!.content).toHaveLength(2)
  })

  it('gives text, tool calls and what has to be replayed', async () => {
    const reply = await collectReply(createAnthropicClient(config, fakeSdk('tool_use').sdk).stream({ messages }))

    expect(reply).toMatchObject({ text: 'Anotado', toolCalls: [call], stopReason: 'tool_calls', replay: { provider: 'anthropic', content } })
  })

  it('sends a replayed turn back untouched', async () => {
    const { stream, sdk } = fakeSdk('end_turn', [])
    await collectReply(createAnthropicClient(config, sdk).stream({ messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'x', replay: { provider: 'anthropic', content } }] }))

    expect((stream.mock.calls[0]![0].messages as Array<{ content: unknown }>)[1]!.content).toBe(content)
  })

  it('never hands over a tool call from a cut or declined turn', async () => {
    for (const [reason, stopReason] of [['max_tokens', 'length'], ['refusal', 'refusal']] as const) {
      const reply = await collectReply(createAnthropicClient(config, fakeSdk(reason).sdk).stream({ messages }))

      expect(reply).toMatchObject({ toolCalls: [], stopReason })
    }
  })

  it('leaves out what other models do not accept', async () => {
    const { stream, sdk } = fakeSdk('end_turn', [])
    await collectReply(createAnthropicClient({ ...config, model: 'claude-haiku-4-5' }, sdk).stream({ messages }))

    expect(stream.mock.calls[0]![0]).not.toHaveProperty('fallbacks')
    expect(stream.mock.calls[0]![0]).not.toHaveProperty('thinking')
  })
})
