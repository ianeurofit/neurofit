import { events, parseArguments, request } from './http'
import type { Fetcher, HttpConfig } from './http'
import { LlmError } from './types'
import type { LlmClient, LlmMessage, LlmStopReason } from './types'

// HU045: the Chat Completions format, shared by Gemini, Grok, DeepSeek, Mistral and OpenRouter.

interface Call { index?: number, id?: string, type?: string, function: { name: string, arguments: string }, [extra: string]: unknown }
interface Delta { content?: string | null, reasoning_content?: string | null, tool_calls?: Array<Omit<Call, 'function'> & { function?: Partial<Call['function']> }> }
interface Chunk { choices?: Array<{ delta?: Delta, finish_reason?: string | null }> }

const STOP_REASONS: Record<string, LlmStopReason> = { stop: 'end', tool_calls: 'tool_calls', length: 'length', content_filter: 'refusal' }

function toMessage(message: LlmMessage, provider: string) {
  if (message.role === 'tool') return { role: 'tool', tool_call_id: message.toolCallId, content: message.content }
  if (message.role !== 'assistant') return { role: message.role, content: message.content }

  const replay = message.replay as { provider?: string, message?: object } | undefined
  if (replay?.provider === provider && replay.message) return replay.message
  return {
    role: 'assistant',
    content: message.content,
    ...(message.toolCalls?.length
      ? { tool_calls: message.toolCalls.map(call => ({ id: call.id, type: 'function', function: { name: call.name, arguments: JSON.stringify(call.arguments) } })) }
      : {}),
  }
}

export function createChatCompletionsClient(config: HttpConfig, fetcher: Fetcher = fetch): LlmClient {
  return {
    async* stream({ messages, tools, signal }) {
      const response = await request(fetcher, `${config.baseUrl}/chat/completions`, config.apiKey, {
        method: 'POST',
        signal,
        body: JSON.stringify({
          model: config.model,
          stream: true,
          messages: messages.map(message => toMessage(message, config.provider)),
          ...(tools?.length ? { tools: tools.map(tool => ({ type: 'function', function: tool })) } : {}),
        }),
      })

      let text = ''
      let reasoning = ''
      let finish = ''
      const calls: Call[] = []
      for await (const chunk of events(response) as AsyncGenerator<Chunk>) {
        const choice = chunk.choices?.[0]
        if (choice?.delta?.content) {
          text += choice.delta.content
          yield { type: 'text', delta: choice.delta.content }
        }
        reasoning += choice?.delta?.reasoning_content ?? ''
        for (const { function: part, ...rest } of choice?.delta?.tool_calls ?? []) {
          const call = calls[typeof rest.index === 'number' ? rest.index : calls.length] ??= { function: { name: '', arguments: '' } }
          // Fields this code does not know (a signature of the model's reasoning) are kept as sent.
          const { index: _index, ...fields } = rest
          Object.assign(call, fields)
          if (part?.name) call.function.name = part.name
          call.function.arguments += part?.arguments ?? ''
        }
        if (choice?.finish_reason) finish = choice.finish_reason
      }
      if (!finish) throw new LlmError('provider_error')

      const complete = calls.filter(Boolean)
      let stopReason = STOP_REASONS[finish] ?? 'end'
      const usable = stopReason === 'end' || stopReason === 'tool_calls'
      if (usable && complete.length) stopReason = 'tool_calls'
      for (const call of complete) call.id ??= `call_${crypto.randomUUID()}`
      if (usable) {
        for (const call of complete) yield { type: 'tool_call', call: { id: call.id!, name: call.function.name, arguments: parseArguments(call.function.arguments) } }
      }

      const replay = usable
        ? {
            provider: config.provider,
            message: { role: 'assistant', content: text, ...(reasoning ? { reasoning_content: reasoning } : {}), ...(complete.length ? { tool_calls: complete.map(call => ({ ...call, type: 'function' })) } : {}) },
          }
        : undefined
      yield { type: 'done', stopReason, replay }
    },
  }
}
