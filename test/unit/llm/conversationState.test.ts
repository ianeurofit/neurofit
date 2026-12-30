import { describe, expect, it } from 'vitest'
import { newConversationState, restoreState, serializeState } from '../../../server/utils/llm/conversationState'

describe('conversation state', () => {
  it('T-HU016-10 comes back identical', () => {
    const state = { pending: ['SLP_003'], lastCodes: ['SLP_001'], retries: 1 }

    expect(restoreState(serializeState(state))).toEqual(state)
    expect(restoreState(JSON.parse(JSON.stringify(serializeState(state))))).toEqual(state)
  })

  it('T-HU016-10 starts clean from an empty or damaged value', () => {
    for (const raw of [null, {}, 'x', { pending: 'no', retries: -2 }]) {
      expect(restoreState(raw)).toEqual(newConversationState())
    }
  })
})
