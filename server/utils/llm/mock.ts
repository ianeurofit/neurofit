import type { LlmClient, LlmRequest, LlmStopReason, LlmToolCall } from './types'

// TK-S3-02: a scripted LlmClient for tests (and the end-to-end run of HU037). No network.

export interface MockTurn {
  text?: string
  toolCalls?: Array<Omit<LlmToolCall, 'id'> & { id?: string }>
  stopReason?: LlmStopReason
}

export function createMockLlm(script: MockTurn[]): LlmClient & { requests: LlmRequest[] } {
  const requests: LlmRequest[] = []
  let turns = 0
  let calls = 0

  return {
    requests,
    async* stream({ signal, ...request }) {
      const turn = script[turns++]
      requests.push({ ...structuredClone(request), signal })
      if (!turn) throw new Error('mock_llm_script_exhausted')

      for (const delta of turn.text?.match(/\S+\s*/g) ?? []) yield { type: 'text', delta }
      for (const call of turn.toolCalls ?? []) yield { type: 'tool_call', call: { id: `call_${++calls}`, ...call } }
      yield { type: 'done', stopReason: turn.stopReason ?? (turn.toolCalls?.length ? 'tool_calls' : 'end') }
    },
  }
}
