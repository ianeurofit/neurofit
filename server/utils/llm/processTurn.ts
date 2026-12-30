import { isConfirmation } from '../../../shared/utils/coverage'
import { canFinish } from '../../../shared/utils/progress'
import { redactForLLM } from '../../../shared/utils/privacy'
import { assertNoDiagnosis, CRISIS_REPLY, crisisResources, detectCrisis } from '../../../shared/utils/safety'
import type { CrisisReason, CrisisResource } from '../../../shared/utils/safety'
import type { Locale } from '../../../shared/types/assessment'
import { collectReply, LlmError } from './types'
import type { LlmClient, LlmMessage } from './types'
import { startTurn } from './conversationState'
import { bindContext, runTool, TOOLS } from './tools'
import type { ToolContext } from './tools/types'

// One turn of the conversation: the message of the patient, what the model does with its tools
// and what is answered. HU015 builds the prompt and the endpoint around it.

const MAX_ROUNDS = 6

export interface TurnInput {
  text: string
  locale: Locale
  /** The system prompt and the previous messages, already without personal data. */
  history: LlmMessage[]
  country?: string
}

export interface TurnResult {
  text: string
  crisis: CrisisReason | null
  /** The help lines, only in a crisis. */
  resources: CrisisResource[]
  /** The code of what went wrong in a turn that still delivered the lines. */
  failed?: string
}

export async function processTurn(input: TurnInput, { client, ctx }: { client: LlmClient, ctx: ToolContext }): Promise<TurnResult> {
  ctx.state = startTurn(ctx.state)
  ctx.locale = input.locale
  let crisis: CrisisReason | null = null
  let failed: string | undefined
  let said = ''

  const failure = (error: unknown) => (error instanceof LlmError ? error.code : 'turn_failed')

  /** The lines are shown even if the alert cannot be stored. */
  async function raise(reason: CrisisReason) {
    if (crisis === reason) return
    crisis = reason
    try {
      await ctx.repo.addSafetyEvent({ assessmentId: ctx.assessmentId, messageId: ctx.messageId, reason })
    }
    catch (error) {
      failed = failure(error)
      console.error('safety_event_failed', ctx.assessmentId, error instanceof Error ? error.message : error)
    }
  }

  // HU019: looked for before the model, so it does not depend on it. The turn goes on.
  const detected = detectCrisis(input.text, input.locale)
  if (detected) await raise(detected)

  // HU018: a yes counts only as the answer to the summary.
  ctx.confirmed = !detected && ctx.state.awaitingConfirmation === true && isConfirmation(input.text)
  ctx.state.awaitingConfirmation = false

  const messages: LlmMessage[] = [...input.history, { role: 'user', content: redactForLLM(input.text) }]
  try {
    for (let round = 0, stop = false; round < MAX_ROUNDS; round++) {
      const reply = await collectReply(client.stream({ messages, tools: TOOLS }))
      said = [said, reply.text.trim()].filter(Boolean).join(' ')
      // After `stop` the model only gets to answer.
      if (stop || !reply.toolCalls.length) break

      messages.push({ role: 'assistant', content: reply.text, toolCalls: reply.toolCalls, replay: reply.replay })
      for (const call of reply.toolCalls) {
        const result = await runTool(bindContext(call, ctx), ctx)
        if (typeof result.escalated === 'string') await raise(result.escalated as CrisisReason)
        stop ||= result.stop === true
        messages.push({ role: 'tool', toolCallId: call.id, content: JSON.stringify(result) })
      }
    }
  }
  catch (error) {
    if (!crisis) throw error
    failed = failure(error)
  }

  // HU018: with everything resolved, the next yes of the patient may close it.
  try {
    ctx.state.awaitingConfirmation = (await ctx.repo.assessment()).status !== 'completed'
      && canFinish(await ctx.repo.questions(), await ctx.repo.answers()).ok
  }
  catch (error) {
    if (!crisis) throw error
    failed = failure(error)
  }

  // HU019 CA-03: nothing reaches the patient that sounds like a diagnosis.
  const check = assertNoDiagnosis(said, input.locale)
  if (!check.safe) said = check.replacement!

  const reason = crisis as CrisisReason | null
  return {
    text: [reason ? CRISIS_REPLY[reason][input.locale] : '', said].filter(Boolean).join(' '),
    crisis: reason,
    resources: reason ? crisisResources(input.country ?? 'CO', input.locale) : [],
    ...(failed ? { failed } : {}),
  }
}
