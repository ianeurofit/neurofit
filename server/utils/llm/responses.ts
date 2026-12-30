import { events, parseArguments, request } from './http'
import type { Fetcher, HttpConfig } from './http'
import { LlmError } from './types'
import type { LlmClient, LlmMessage, LlmStopReason } from './types'

// HU045: OpenAI's Responses API, which its newest models require to call tools.

interface Item { type: string, call_id?: string, name?: string, arguments?: string }
interface Event { type: string, delta?: string, response?: { output?: Item[], incomplete_details?: { reason?: string } } }

function toItems(message: LlmMessage, provider: string): object[] {
  if (message.role === 'system') return []
  if (message.role === 'tool') return [{ type: 'function_call_output', call_id: message.toolCallId, output: message.content }]
  if (message.role !== 'assistant') return [{ role: 'user', content: message.content }]

  const replay = message.replay as { provider?: string, output?: Item[] } | undefined
  if (replay?.provider === provider && replay.output) return replay.output
  return [
    ...(message.content ? [{ role: 'assistant', content: message.content }] : []),
    ...(message.toolCalls ?? []).map(call => ({ type: 'function_call', call_id: call.id, name: call.name, arguments: JSON.stringify(call.arguments) })),
  ]
}

export function createResponsesClient(config: HttpConfig, fetcher: Fetcher = fetch): LlmClient {
  return {
    async* stream({ messages, tools, signal }) {
      const instructions = messages.filter(message => message.role === 'system').map(message => message.content).join('\n\n')
      const response = await request(fetcher, `${config.baseUrl}/responses`, config.apiKey, {
        method: 'POST',
        signal,
        body: JSON.stringify({
          model: config.model,
          stream: true,
          // Nothing is kept at the provider: the reasoning travels encrypted with the history.
          store: false,
          include: ['reasoning.encrypted_content'],
          input: messages.flatMap(message => toItems(message, config.provider)),
          ...(instructions ? { instructions } : {}),
          ...(tools?.length ? { tools: tools.map(tool => ({ type: 'function', ...tool, strict: false })) } : {}),
        }),
      })

      let last: Event | undefined
      for await (const event of events(response) as unknown as AsyncGenerator<Event>) {
        if (event.type === 'response.output_text.delta' && event.delta) yield { type: 'text', delta: event.delta }
        if (event.type === 'response.failed' || event.type === 'error') throw new LlmError('provider_error')
        if (event.type === 'response.completed' || event.type === 'response.incomplete') last = event
      }
      if (!last?.response) throw new LlmError('provider_error')

      const output = last.response.output ?? []
      const calls = output.filter(item => item.type === 'function_call')
      let stopReason: LlmStopReason = calls.length ? 'tool_calls' : 'end'
      if (last.type === 'response.incomplete') stopReason = last.response.incomplete_details?.reason === 'content_filter' ? 'refusal' : 'length'
      const usable = last.type === 'response.completed'
      if (usable) {
        for (const call of calls) yield { type: 'tool_call', call: { id: call.call_id!, name: call.name!, arguments: parseArguments(call.arguments ?? '') } }
      }
      yield { type: 'done', stopReason, replay: usable ? { provider: config.provider, output } : undefined }
    },
  }
}
