import type { AnswerInsert } from '../../answers'
import type { SaveQuestion } from '../../saveAnswer'
import type { ConversationState } from '../conversationState'
import type { CrisisReason } from '../../../../shared/utils/safety'
import type { AssessmentStatus, AnswerState, AnswerValue, Condition, HintExample, Locale, LocalizedText, AnswerSource, ConversationalHint } from '../../../../shared/types/assessment'

export type ToolQuestion = Pick<SaveQuestion, 'id' | 'code' | 'type' | 'config' | 'required' | 'allows_decline'> & {
  options: Array<SaveQuestion['options'][number] & { label?: LocalizedText }>
  dependsOn: Condition | null
  /** HU033: phrases and the value they stand for (HU017). */
  examples?: HintExample[]
  /** HU015: what the assistant brings the question up with. */
  hint?: ConversationalHint | null
}

export interface StoredAnswer { questionCode: string, value: AnswerValue | null, state: AnswerState, needsConfirmation: boolean }

export type ExtractionAction = 'saved' | 'updated' | 'needs_confirmation' | 'not_answered' | 'rejected' | 'escalated' | 'finished' | 'finish_rejected'

export interface SafetyEvent { assessmentId: string, messageId: string, reason: CrisisReason }

export interface ToolEvent {
  assessmentId: string
  messageId: string
  questionId: string | null
  action: ExtractionAction
  payload: Record<string, unknown>
}

/** What the tools may do with the database, always inside one assessment. */
export interface ToolRepo {
  assessment: () => Promise<{ status: AssessmentStatus }>
  /** The active questions of the version of the assessment, in order. */
  questions: () => Promise<ToolQuestion[]>
  answers: () => Promise<StoredAnswer[]>
  upsertAnswer: (row: AnswerInsert) => Promise<void>
  flagAnswer: (questionId: string) => Promise<void>
  addEvent: (event: ToolEvent) => Promise<void>
  /** HU019: the same message and reason are stored once. */
  addSafetyEvent: (event: SafetyEvent) => Promise<void>
  /** Completes the assessment and generates its results. */
  finish: () => Promise<void>
}

/**
 * The assessment, the message and the author come from the session on the server, never from
 * the model.
 */
export interface ToolContext {
  assessmentId: string
  /** The message of the patient this turn answers. */
  messageId: string
  answeredBy: string
  /** The language of the conversation; Spanish when not said. */
  locale?: Locale
  threshold?: number
  /** HU018: this message of the patient confirms the summary; only then may it be finished. */
  confirmed?: boolean
  /** HU012: `evaluator` when they answer for a patient; `conversation` when not said. */
  source?: AnswerSource
  /** Updated by each call; the caller stores it. */
  state: ConversationState
  repo: ToolRepo
}

/** What goes back to the model. `stop`: no more tool calls in this turn, answer the patient. */
export type ToolResult = { ok: boolean, error?: string, stop?: boolean, retriesLeft?: number } & Record<string, unknown>
