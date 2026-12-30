// HU016 RF-09: what `conversations.state` keeps so a conversation can be resumed.

export interface ConversationState {
  /** Codes of the required questions still to be resolved. */
  pending: string[]
  /** The last questions talked about, newest last. */
  lastCodes: string[]
  /** Rejected tool calls in the current turn. */
  retries: number
  /** HU018: everything is resolved and the patient was asked to confirm the summary. */
  awaitingConfirmation?: boolean
}

export const newConversationState = (): ConversationState => ({ pending: [], lastCodes: [], retries: 0 })

/** The retries are per turn: a new message of the patient starts them again. */
export const startTurn = (state: ConversationState): ConversationState => ({ ...state, retries: 0 })

const codes = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [])

export const serializeState = (state: ConversationState) => ({
  pending: state.pending,
  lastCodes: state.lastCodes,
  retries: state.retries,
  ...(state.awaitingConfirmation ? { awaitingConfirmation: true } : {}),
})

export function restoreState(raw: unknown): ConversationState {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof ConversationState, unknown>>
  return {
    pending: codes(data.pending),
    lastCodes: codes(data.lastCodes),
    retries: typeof data.retries === 'number' && data.retries > 0 ? data.retries : 0,
    ...(data.awaitingConfirmation === true ? { awaitingConfirmation: true } : {}),
  }
}
