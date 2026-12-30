import Anthropic from '@anthropic-ai/sdk'
import { LlmError } from './types'
import type { LlmClient, LlmMessage, LlmRequest, LlmStopReason } from './types'

// HU045: the adapter of LlmClient for Claude. The only file that knows Anthropic's API.

export interface ProviderConfig { apiKey: string, model: string, region: string }

/** Models that keep their thinking across turns and accept a server-side fallback on a refusal. */
const CURRENT_MODELS = /^claude-(fable-5-[12]|opus-5(-[56])?|sonnet-5-[56])$/

type Blocks = Anthropic.Beta.BetaContentBlockParam[]

function replayed(message: LlmMessage): Blocks | null {
  const replay = message.role === 'assistant' ? message.replay as { provider?: string, content?: Blocks } | undefined : undefined
  return replay?.provider === 'anthropic' && replay.content ? replay.content : null
}

/** System text goes apart, and the results of one turn's tool calls go in a single message. */
function toMessages(messages: LlmMessage[]): Anthropic.Beta.BetaMessageParam[] {
  const out: Anthropic.Beta.BetaMessageParam[] = []
  let results: Anthropic.Beta.BetaToolResultBlockParam[] | null = null

  for (const message of messages) {
    if (message.role === 'system') continue
    if (message.role === 'tool') {
      if (!results) {
        results = []
        out.push({ role: 'user', content: results })
      }
      results.push({ type: 'tool_result', tool_use_id: message.toolCallId, content: message.content })
      continue
    }
    results = null
    if (message.role !== 'assistant') {
      out.push({ role: 'user', content: message.content })
      continue
    }
    out.push({
      role: 'assistant',
      content: replayed(message) ?? [
        ...(message.content ? [{ type: 'text' as const, text: message.content }] : []),
        ...(message.toolCalls ?? []).map(call => ({ type: 'tool_use' as const, id: call.id, name: call.name, input: call.arguments })),
      ],
    })
  }
  return out
}

function toParams({ apiKey: _key, model, region }: ProviderConfig, { messages, tools }: LlmRequest) {
  const system = messages.filter(message => message.role === 'system').map(message => message.content).join('\n\n')

  return {
    model,
    max_tokens: 64000,
    inference_geo: region,
    messages: toMessages(messages),
    ...(system ? { system } : {}),
    ...(tools?.length
      ? { tools: tools.map(tool => ({ name: tool.name, description: tool.description, input_schema: tool.parameters as Anthropic.Beta.BetaTool.InputSchema, eager_input_streaming: true })) }
      : {}),
    ...(CURRENT_MODELS.test(model)
      ? {
          // The system prompt changes from turn to turn: drop the thinking it invalidates instead of failing.
          thinking: { type: 'adaptive' as const, block_binding: { prefix_mismatch_behavior: 'drop_block' as const } },
          fallbacks: 'default' as const,
          betas: ['server-side-fallback-2026-07-01', 'thinking-binding-controls-2026-08-01'],
        }
      : {}),
  }
}

const STOP_REASONS: Record<string, LlmStopReason> = {
  end_turn: 'end',
  tool_use: 'tool_calls',
  max_tokens: 'length',
  model_context_window_exceeded: 'length',
  refusal: 'refusal',
}

function toLlmError(error: unknown): LlmError {
  if (error instanceof Anthropic.AuthenticationError) return new LlmError('invalid_key')
  if (error instanceof Anthropic.PermissionDeniedError) return new LlmError('forbidden')
  if (error instanceof Anthropic.NotFoundError) return new LlmError('unknown_model')
  if (error instanceof Anthropic.BadRequestError) return new LlmError('bad_request')
  if (error instanceof Anthropic.RateLimitError) return new LlmError('rate_limited')
  if (error instanceof Anthropic.APIConnectionError) return new LlmError('unreachable')
  return new LlmError('provider_error')
}

export function createAnthropicClient(config: ProviderConfig, sdk: Anthropic = new Anthropic({ apiKey: config.apiKey })): LlmClient {
  return {
    async* stream(request) {
      let message: Anthropic.Beta.BetaMessage
      try {
        const stream = sdk.beta.messages.stream(toParams(config, request), { signal: request.signal })
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') yield { type: 'text', delta: event.delta.text }
        }
        message = await stream.finalMessage()
      }
      catch (error) {
        throw toLlmError(error)
      }

      const stopReason = STOP_REASONS[message.stop_reason ?? ''] ?? 'end'
      // A cut or declined turn can carry half a tool call: it is never run.
      if (stopReason === 'tool_calls') {
        const from = message.content.findLastIndex(block => block.type === 'fallback') + 1
        for (const block of message.content.slice(from)) {
          if (block.type === 'tool_use') yield { type: 'tool_call', call: { id: block.id, name: block.name, arguments: block.input } }
        }
      }
      const replay = stopReason === 'end' || stopReason === 'tool_calls' ? { provider: 'anthropic', content: message.content } : undefined
      yield { type: 'done', stopReason, replay }
    },
  }
}
