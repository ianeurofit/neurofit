import { describe, expect, it } from 'vitest'
import { runTool, TOOLS } from '../../../server/utils/llm/tools'
import { call, toolContext } from '../../fixtures/toolContext'

describe('assistant tools', () => {
  it('T-HU016-01 offers exactly six tools', () => {
    expect(TOOLS.map(tool => tool.name)).toEqual([
      'get_conversation_state', 'save_answer', 'flag_for_confirmation',
      'mark_not_answered', 'escalate_safety', 'finish_assessment',
    ])
  })

  it('T-HU016-01 rejects any other name', async () => {
    const { ctx, written, events } = toolContext()

    expect(await runTool(call('delete_answer', { question_code: 'SLP_001' }), ctx)).toMatchObject({ ok: false, error: 'unknown_tool' })
    expect(written).toEqual([])
    expect(events.map(event => event.action)).toEqual(['rejected'])
  })
})
