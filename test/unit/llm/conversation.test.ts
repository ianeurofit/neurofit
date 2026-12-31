import { describe, expect, it, vi } from 'vitest'
import { sendMessage } from '../../../server/utils/conversation'
import type { ConversationDeps } from '../../../server/utils/conversation'
import { createMockLlm } from '../../../server/utils/llm/mock'
import { LlmError } from '../../../server/utils/llm/types'
import { saveCall, toolContext } from '../../fixtures/toolContext'
import type { AssessmentStatus } from '../../../shared/types/assessment'

function setup({ status = 'in_progress' as AssessmentStatus | null, script = [{ text: 'Cuéntame más.' }] as Parameters<typeof createMockLlm>[0], available = true } = {}) {
  const tools = toolContext()
  const llm = createMockLlm(script)
  const added: Array<[string, string]> = []
  const deps: ConversationDeps = {
    loadAssessment: async () => (status ? { status } : null),
    openThread: async () => ({ id: 'c1', state: {}, messages: [{ role: 'user', content: 'mi correo es ana@example.com' }] }),
    addMessage: async (_, role, content) => (added.push([role, content]), 'm1'),
    saveState: vi.fn(async () => {}),
    startConversation: vi.fn(async () => {}),
    repo: () => tools.ctx.repo,
    client: async () => {
      if (!available) throw new LlmError('assistant_unavailable')
      return llm
    },
  }
  const send = (message: unknown) => sendMessage(deps, { assessmentId: 'a1', userId: 'p1', role: 'user', body: { message, locale: 'es' } })
  return { deps, send, added, llm, tools }
}

describe('sendMessage', () => {
  it('HU015 stores both sides of the turn and returns the reply', async () => {
    const { send, added, llm, tools, deps } = setup({ script: [{ toolCalls: [saveCall('SLP_001', '5')] }, { text: '¿Y cómo descansas?' }] })

    const turn = await send(' duermo poco ')

    expect(turn).toMatchObject({ reply: '¿Y cómo descansas?', crisis: null, status: 'in_progress', percent: 50 })
    expect(added).toEqual([['user', 'duermo poco'], ['assistant', '¿Y cómo descansas?']])
    expect(tools.written[0]).toMatchObject({ source: 'conversation', answered_by: 'p1' })
    expect(deps.saveState).toHaveBeenCalled()
    // What goes to the provider has no personal data.
    expect(JSON.stringify(llm.requests[0]!.messages)).not.toContain('ana@example.com')
  })

  it.each([[''], ['x'.repeat(2001)], [5]])('HU015 422 for a message that cannot be sent', async (message) => {
    await expect(setup().send(message)).rejects.toMatchObject({ statusCode: 422 })
  })

  it.each([[null, 404], ['completed', 409], ['abandoned', 409]] as const)('HU015 %s answers %i', async (status, statusCode) => {
    await expect(setup({ status }).send('hola')).rejects.toMatchObject({ statusCode })
  })

  it('HU015 without an assistant it says so, but the help lines still arrive', async () => {
    await expect(setup({ available: false }).send('hola')).rejects.toMatchObject({ statusCode: 503 })
    expect(await setup({ available: false }).send('quiero morirme')).toMatchObject({ crisis: 'self_harm' })
  })
})
