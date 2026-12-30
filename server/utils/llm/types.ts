// TK-S3-01 (D-6): the conversational engine talks to this interface, never to a provider.
// Each provider gets an adapter (HU045); tests use `createMockLlm`.

/** A function the model may ask to run. `parameters` is its JSON Schema. */
export interface LlmTool { name: string, description: string, parameters: Record<string, unknown> }

/** The model asking for a tool. `arguments` comes unchecked: whoever runs it validates it. */
export interface LlmToolCall { id: string, name: string, arguments: unknown }

export type LlmMessage =
  | { role: 'system' | 'user', content: string }
  | { role: 'assistant', content: string, toolCalls?: LlmToolCall[] }
  /** The result of a tool call, sent back to the model. */
  | { role: 'tool', toolCallId: string, content: string }

export interface LlmRequest { messages: LlmMessage[], tools?: LlmTool[], signal?: AbortSignal }

/** `refusal`: the provider declined to answer; `length`: it was cut short. */
export type LlmStopReason = 'end' | 'tool_calls' | 'length' | 'refusal'

/** A reply arrives in pieces; `done` is always the last one. */
export type LlmEvent =
  | { type: 'text', delta: string }
  | { type: 'tool_call', call: LlmToolCall }
  | { type: 'done', stopReason: LlmStopReason }

export interface LlmClient { stream: (request: LlmRequest) => AsyncIterable<LlmEvent> }

export interface LlmReply { text: string, toolCalls: LlmToolCall[], stopReason: LlmStopReason }

/** The whole reply, for when nothing is shown while it arrives. */
export async function collectReply(events: AsyncIterable<LlmEvent>): Promise<LlmReply> {
  const reply: LlmReply = { text: '', toolCalls: [], stopReason: 'end' }
  let done = false

  for await (const event of events) {
    if (event.type === 'text') reply.text += event.delta
    else if (event.type === 'tool_call') reply.toolCalls.push(event.call)
    else {
      reply.stopReason = event.stopReason
      done = true
    }
  }
  // A stream that just stops is a failure, not a short answer.
  if (!done) throw new Error('llm_stream_interrupted')
  return reply
}
