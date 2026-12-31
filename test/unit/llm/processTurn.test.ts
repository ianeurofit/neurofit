import { describe, expect, it } from 'vitest'
import { processTurn } from '../../../server/utils/llm/processTurn'
import { createMockLlm } from '../../../server/utils/llm/mock'
import { LlmError } from '../../../server/utils/llm/types'
import type { LlmClient } from '../../../server/utils/llm/types'
import { call, saveCall, toolContext } from '../../fixtures/toolContext'

/** A model that answers with each reply in turn and keeps what it was sent. */
function scripted(...replies: Parameters<typeof createMockLlm>[0]) {
  const client = createMockLlm(replies)
  return { client, requests: client.requests }
}

const input = (text: string) => ({ text, locale: 'es' as const, history: [] })

describe('processTurn', () => {
  it('T-HU019-02 in a crisis it raises the alert, gives the lines and still keeps the answers', async () => {
    const { ctx, written, safety } = toolContext()
    const { client } = scripted({ toolCalls: [saveCall('SLP_001', '5')] }, { text: 'Gracias por contarlo.' })

    const turn = await processTurn(input('duermo poco y no quiero seguir viviendo'), { client, ctx })

    expect(safety).toEqual([{ assessmentId: 'a1', messageId: 'm1', reason: 'self_harm' }])
    expect(turn.crisis).toBe('self_harm')
    expect(turn.resources.map(resource => resource.phone)).toContain('106')
    expect(turn.text).toContain('Gracias por contarlo.')
    expect(written).toHaveLength(1)
  })

  it('T-HU019-02 the lines arrive even when the model fails', async () => {
    const { ctx, safety } = toolContext()
    const client: LlmClient = {
      stream() {
        throw new LlmError('unreachable')
      },
    }

    const turn = await processTurn(input('quiero morirme'), { client, ctx })

    expect(turn).toMatchObject({ crisis: 'self_harm', failed: 'unreachable' })
    expect(turn.resources.length).toBeGreaterThan(0)
    expect(safety).toHaveLength(1)
  })

  it('T-HU019-02 without a crisis, a failure of the model is a failure', async () => {
    const client: LlmClient = {
      stream() {
        throw new LlmError('unreachable')
      },
    }

    await expect(processTurn(input('duermo poco'), { client, ctx: toolContext().ctx })).rejects.toThrow('unreachable')
  })

  it('T-HU019-02 an escalation decided by the model raises the same alert', async () => {
    const { ctx, safety } = toolContext()
    const { client } = scripted({ toolCalls: [call('escalate_safety', { kind: 'acute_neuro', evidence: 'raro' })] }, { text: 'Entiendo.' })

    const turn = await processTurn(input('me siento muy raro'), { client, ctx })

    expect(turn.crisis).toBe('acute_neuro')
    expect(safety).toEqual([{ assessmentId: 'a1', messageId: 'm1', reason: 'acute_neuro' }])
  })

  it('T-HU019-04 a diagnosis of the model is replaced by the safe answer', async () => {
    const { client } = scripted({ text: 'Tienes Alzheimer.' })

    const turn = await processTurn(input('olvido cosas'), { client, ctx: toolContext().ctx })

    expect(turn.text).not.toContain('Alzheimer')
    expect(turn.text).toContain('no es un diagnóstico')
  })

  it('T-HU019-02 sends the words without personal data and gives each tool its result', async () => {
    const { client, requests } = scripted({ toolCalls: [saveCall('SLP_001', '5')] }, { text: 'Listo.' })

    await processTurn(input('escríbeme a ana@x.com, duermo poco'), { client, ctx: toolContext().ctx })

    expect(JSON.stringify(requests)).not.toContain('ana@x.com')
    expect(requests[1]!.messages.at(-1)).toMatchObject({ role: 'tool', toolCallId: 'call-save_answer' })
  })

  it('T-HU019-02 a model that keeps calling tools is stopped', async () => {
    const { client, requests } = scripted(...Array.from({ length: 20 }, () => ({ toolCalls: [call('get_conversation_state')] })))

    await processTurn(input('hola'), { client, ctx: toolContext().ctx })

    expect(requests.length).toBeLessThanOrEqual(6)
  })

  const answered = (code: string) => ({ questionCode: code, value: '3', state: 'answered' as const, needsConfirmation: false })
  const complete = () => toolContext({ answers: [answered('SLP_001'), answered('SLP_003')] })

  it('T-HU018-03 does not finish without the confirmation of the patient', async () => {
    const { ctx, finished, events } = complete()
    const { client } = scripted({ toolCalls: [call('finish_assessment')] }, { text: 'Antes dime si está todo bien.' })

    await processTurn(input('duermo poco'), { client, ctx })

    expect(finished()).toBe(0)
    expect(events.map(event => event.action)).toContain('finish_rejected')
    expect(ctx.state.awaitingConfirmation).toBe(true)
  })

  it('T-HU018-03 finishes after a yes to the summary, not before it was asked', async () => {
    const early = complete()
    await processTurn(input('sí'), { client: scripted({ toolCalls: [call('finish_assessment')] }, { text: 'Vale.' }).client, ctx: early.ctx })
    expect(early.finished()).toBe(0)

    const later = complete()
    later.ctx.state.awaitingConfirmation = true
    await processTurn(input('sí, está todo bien'), { client: scripted({ toolCalls: [call('finish_assessment')] }, { text: 'Listo.' }).client, ctx: later.ctx })
    expect(later.finished()).toBe(1)
  })

  it('T-HU015-03 saves every answer of one message, in order', async () => {
    const { ctx, written } = toolContext()
    const { client } = scripted({ toolCalls: [saveCall('SLP_001', '5'), saveCall('SLP_003', '6')] }, { text: 'Entiendo.' })

    await processTurn(input('duermo unas 5 horas y me despierto mucho'), { client, ctx })

    expect(written.map(row => row.question_id)).toEqual(['id-SLP_001', 'id-SLP_003'])
  })
})
