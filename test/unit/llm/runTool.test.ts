import { describe, expect, it } from 'vitest'
import { startTurn } from '../../../server/utils/llm/conversationState'
import { runTool } from '../../../server/utils/llm/tools'
import { call, question, saveCall, toolContext } from '../../fixtures/toolContext'

describe('runTool', () => {
  it('T-HU016-05 stops retrying at the third invalid call of a turn', async () => {
    const { ctx, written, events } = toolContext()

    expect(await runTool(saveCall('SLP_001', '7'), ctx)).toMatchObject({ ok: false, error: 'unknown_option', retriesLeft: 1 })
    expect(await runTool(call('save_answer', { question_code: 'SLP_001' }), ctx)).toMatchObject({ ok: false, error: 'invalid_arguments', retriesLeft: 0 })
    expect(await runTool(saveCall('SLP_001', '8'), ctx)).toMatchObject({ ok: false, stop: true })
    // Once exhausted, nothing more is written in this turn, not even a valid value.
    expect(await runTool(saveCall('SLP_001', '5'), ctx)).toMatchObject({ ok: false, error: 'retries_exhausted', stop: true })
    expect(written).toEqual([])
    expect(events.map(event => event.action)).toEqual(['rejected', 'rejected', 'rejected'])

    ctx.state = startTurn(ctx.state)
    expect(await runTool(saveCall('SLP_001', '5'), ctx)).toMatchObject({ ok: true })
  })

  it('T-HU016-07 saves and leaves a saved event with its message', async () => {
    const { ctx, written, events } = toolContext()

    expect(await runTool(saveCall('SLP_001', '5'), ctx)).toMatchObject({ ok: true, saved: 'SLP_001' })
    expect(written).toEqual([expect.objectContaining({
      assessment_id: 'a1', question_id: 'id-SLP_001', value: { v: '5' }, source: 'conversation',
      confidence: 0.9, evidence: 'duermo poco', needs_confirmation: false, answered_by: 'patient-1',
    })])
    expect(events).toEqual([expect.objectContaining({ assessmentId: 'a1', messageId: 'm1', questionId: 'id-SLP_001', action: 'saved' })])
    expect(ctx.state.lastCodes).toEqual(['SLP_001'])
    expect(ctx.state.pending).toEqual(['SLP_003'])
  })

  it('T-HU016-03 keeps a doubtful answer marked to confirm', async () => {
    const { ctx, written, events } = toolContext()

    expect(await runTool(saveCall('SLP_001', '5', 0.6), ctx)).toMatchObject({ ok: true, needsConfirmation: true })
    expect(written[0]).toMatchObject({ needs_confirmation: true, confidence: 0.6 })
    expect(events[0]!.action).toBe('needs_confirmation')
  })

  it('T-HU016-08 a correction overwrites the answer and records an update', async () => {
    const { ctx, written, events } = toolContext({ answers: [{ questionCode: 'SLP_001', value: '5', state: 'answered', needsConfirmation: false }] })

    await runTool(saveCall('SLP_001', '6'), ctx)

    expect(written[0]).toMatchObject({ question_id: 'id-SLP_001', value: { v: '6' } })
    expect(events[0]!.action).toBe('updated')
  })

  it('T-HU016-09 refuses to finish with required questions pending', async () => {
    const { ctx, events, finished } = toolContext()

    expect(await runTool(call('finish_assessment'), ctx)).toMatchObject({ ok: false, error: 'pending_required', pending: ['SLP_001', 'SLP_003'] })
    expect(finished()).toBe(0)
    expect(events[0]!.action).toBe('finish_rejected')
  })

  it('T-HU016-09 finishes once nothing is pending', async () => {
    const { ctx, events, finished } = toolContext({ questions: [question('SLP_001')], confirmed: true })
    await runTool(saveCall('SLP_001', '5'), ctx)

    expect(await runTool(call('finish_assessment'), ctx)).toMatchObject({ ok: true })
    expect(finished()).toBe(1)
    expect(events.at(-1)!.action).toBe('finished')
  })

  it('T-HU016-02 a closed assessment takes nothing', async () => {
    const { ctx, written } = toolContext({ status: 'completed' })

    expect(await runTool(saveCall('SLP_001', '5'), ctx)).toMatchObject({ ok: false, error: 'assessment_closed', stop: true })
    expect(written).toEqual([])
  })

  it('T-HU016-04 a code of another test is rejected', async () => {
    const { ctx } = toolContext()

    expect(await runTool(saveCall('OTHER_001', '5'), ctx)).toMatchObject({ ok: false, error: 'question_not_in_version' })
  })

  it('T-HU016-07 marks "prefers not to answer" only where it is allowed', async () => {
    const { ctx, written, events } = toolContext({ questions: [question('SLP_001'), question('EMO_001', { allows_decline: true })] })

    expect(await runTool(call('mark_not_answered', { question_code: 'SLP_001' }), ctx)).toMatchObject({ ok: false, error: 'decline_not_allowed' })
    expect(await runTool(call('mark_not_answered', { question_code: 'EMO_001' }), ctx)).toMatchObject({ ok: true })
    expect(written[0]).toMatchObject({ question_id: 'id-EMO_001', state: 'declined', value: null, source: 'conversation' })
    expect(events.map(event => event.action)).toEqual(['rejected', 'not_answered'])
  })

  it('T-HU016-07 flags a stored answer to confirm it', async () => {
    const { ctx, answers, events } = toolContext({ answers: [{ questionCode: 'SLP_001', value: '5', state: 'answered', needsConfirmation: false }] })

    expect(await runTool(call('flag_for_confirmation', { question_code: 'SLP_003' }), ctx)).toMatchObject({ ok: false, error: 'nothing_to_confirm' })
    expect(await runTool(call('flag_for_confirmation', { question_code: 'SLP_001' }), ctx)).toMatchObject({ ok: true })
    expect(answers[0]!.needsConfirmation).toBe(true)
    expect(events.at(-1)!.action).toBe('needs_confirmation')
  })

  it('T-HU016-01 reports the state of the conversation', async () => {
    const { ctx } = toolContext({ answers: [{ questionCode: 'SLP_001', value: '5', state: 'answered', needsConfirmation: true }] })

    expect(await runTool(call('get_conversation_state'), ctx)).toMatchObject({ ok: true, pending: ['SLP_003'], toConfirm: ['SLP_001'] })
  })

  it('T-HU016-07 an escalation is never refused', async () => {
    // Closed assessment, retries exhausted and incomplete arguments: it still gets through.
    const { ctx, events } = toolContext({ status: 'completed' })
    ctx.state.retries = 5

    expect(await runTool(call('escalate_safety', { kind: 'self_harm', evidence: 'no quiero seguir' }), ctx)).toMatchObject({ ok: true, escalated: 'self_harm' })
    expect(await runTool(call('escalate_safety', {}), ctx)).toMatchObject({ ok: true, escalated: 'other' })
    expect(events.map(event => event.action)).toEqual(['escalated', 'escalated'])
  })

  it('T-HU017-01 marks to confirm an answer the words do not support', async () => {
    const frequency = ['never', 'rarely', 'sometimes', 'often', 'always'].map(value => ({ value, score: null, isExclusive: false }))
    const { ctx, written } = toolContext({ questions: [question('SLP_003', { options: frequency })] })

    const result = await runTool(call('save_answer', { question_code: 'SLP_003', value: 'always', confidence: 0.95, evidence: 'casi nunca' }), ctx)

    // The model's value is kept; only the mark changes.
    expect(result).toMatchObject({ ok: true, needsConfirmation: true })
    expect(written[0]).toMatchObject({ value: { v: 'always' }, needs_confirmation: true })
  })

  it('T-HU017-02 T-HU017-03 asks for the anchor or for a clear yes before saving', async () => {
    const { ctx, written } = toolContext({ questions: [
      question('STR_001', { type: 'numeric_scale', options: [] }),
      question('DAT_009', { type: 'true_false', options: [] }),
    ] })

    expect(await runTool(call('save_answer', { question_code: 'STR_001', value: 7, confidence: 0.9, evidence: 'bastante' }), ctx))
      .toMatchObject({ ok: false, error: 'needs_anchor' })
    expect(await runTool(call('save_answer', { question_code: 'DAT_009', value: true, confidence: 0.9, evidence: 'depende' }), ctx))
      .toMatchObject({ ok: false, error: 'needs_clarification' })
    expect(written).toEqual([])
    expect(ctx.state.retries).toBe(0)
  })
})
