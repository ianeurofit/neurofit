import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readBody } from 'h3'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import type { AssessmentView, FormQuestion } from '#shared/types/assessment'

const ID = 'a0000000-0000-0000-0000-000000000011'
const base = `/api/assessments/${ID}`

const q = (code: string, sectionId: string, position: number, extra: Partial<FormQuestion> = {}): FormQuestion => ({
  id: `id-${code}`, sectionId, code, prompt: { es: code }, type: 'single_choice', config: {}, required: true, allowsDecline: false,
  position, dependsOn: null, options: [{ value: 'a', label: { es: 'A' }, isExclusive: false }, { value: 'b', label: { es: 'B' }, isExclusive: false }], ...extra,
})

function view(status: AssessmentView['assessment']['status'] = 'in_progress', answers: AssessmentView['answers'] = []): AssessmentView {
  return {
    assessment: { id: ID, patientId: 'p1', status, testId: 't1', testVersion: 1, startedAt: null, completedAt: null },
    test: { code: 'TEST_1', title: { es: 'Test 1' } },
    sections: [{ id: 's1', code: 'DAT', title: { es: 'Datos' }, position: 1 }, { id: 's2', code: 'MEM', title: { es: 'Memoria' }, position: 2 }],
    questions: [q('DAT_001', 's1', 1), q('MEM_001', 's2', 1, { allowsDecline: true }), q('MEM_002', 's2', 2, { required: false })],
    answers,
  }
}

let current: AssessmentView
let saves: Array<{ code: string, body: Record<string, unknown> }>
let completes: number

describe('useAssessment', () => {
  beforeEach(() => {
    clearNuxtData()
    current = view()
    saves = []
    completes = 0
    registerEndpoint(base, () => current)
    for (const code of ['DAT_001', 'MEM_001', 'MEM_002']) {
      registerEndpoint(`${base}/answers/${code}`, {
        method: 'PUT',
        handler: async (event) => {
          const body = await readBody(event)
          saves.push({ code, body })
          return { questionCode: code, value: body.value ?? null, state: body.declined ? 'declined' : 'answered', answeredAt: '' }
        },
      })
    }
    registerEndpoint(`${base}/complete`, { method: 'POST', handler: () => (completes++, { id: ID, status: 'completed', completedAt: '2026-11-24T10:00:00Z' }) })
  })

  it('T-HU011-03 two changes within 400 ms make a single save, then the state is saved', async () => {
    const engine = useAssessment(ID)
    await vi.waitFor(() => expect(engine.steps.value).toHaveLength(2))

    engine.setAnswer('DAT_001', 'a')
    engine.setAnswer('DAT_001', 'b')
    expect(engine.saveStatus.value).toBe('saving')

    await vi.waitFor(() => expect(engine.saveStatus.value).toBe('saved'), { timeout: 2000 })
    expect(saves).toEqual([{ code: 'DAT_001', body: { value: 'b' } }])
  })

  it('T-HU011-05 goTo(1) moves while in progress, and does nothing once completed', async () => {
    const engine = useAssessment(ID)
    await vi.waitFor(() => expect(engine.steps.value).toHaveLength(2))

    expect(engine.goTo(1)).toBe(true)
    expect(engine.currentIndex.value).toBe(1)
    expect(engine.progress.value).toEqual({ current: 2, total: 2, percent: 100 })

    clearNuxtData()
    current = view('completed')
    const done = useAssessment(ID)
    await vi.waitFor(() => expect(done.status.value).toBe('completed'))
    expect(done.goTo(1)).toBe(false)
    expect(done.currentIndex.value).toBe(0)
  })

  it('HU011 CA-04 resumes on the section of the first pending question, with the answers loaded', async () => {
    current = view('in_progress', [{ questionCode: 'DAT_001', value: 'a', state: 'answered' }])
    const engine = useAssessment(ID)

    await vi.waitFor(() => expect(engine.currentIndex.value).toBe(1))
    expect(engine.answerOf('DAT_001')).toMatchObject({ value: 'a', state: 'answered' })
  })

  it('HU013 an invalid value is not sent and its error is kept', async () => {
    const engine = useAssessment(ID)
    await vi.waitFor(() => expect(engine.steps.value).toHaveLength(2))

    engine.setAnswer('DAT_001', 'zzz')
    await new Promise(resolve => setTimeout(resolve, 500))

    expect(saves).toEqual([])
    expect(engine.errors.value.DAT_001).toBe('unknown_option')
  })

  it('HU011 CA-07 declining saves the declined state', async () => {
    const engine = useAssessment(ID)
    await vi.waitFor(() => expect(engine.steps.value).toHaveLength(2))

    engine.decline('DAT_001')
    engine.decline('MEM_001')
    await vi.waitFor(() => expect(saves).toEqual([{ code: 'MEM_001', body: { declined: true } }]), { timeout: 2000 })
    expect(engine.answerOf('MEM_001')).toMatchObject({ state: 'declined', value: null })
    expect(engine.answerOf('DAT_001')).toBeNull()
  })

  it('HU011 CA-06 CA-08 finishing with a required question pending lists it; with all resolved it completes', async () => {
    const engine = useAssessment(ID)
    await vi.waitFor(() => expect(engine.steps.value).toHaveLength(2))

    expect(await engine.finish()).toEqual({ ok: false, pending: ['DAT_001', 'MEM_001'] })
    expect(engine.pending.value).toEqual(['DAT_001', 'MEM_001'])
    expect(completes).toBe(0)

    engine.setAnswer('DAT_001', 'a')
    engine.setAnswer('MEM_001', 'b')
    expect(await engine.finish()).toEqual({ ok: true })
    expect(saves.map(save => save.code).sort()).toEqual(['DAT_001', 'MEM_001'])
    expect(completes).toBe(1)
    expect(engine.status.value).toBe('completed')
  })

  it('HU011 CA-06 jumpTo opens the section of a pending question', async () => {
    const engine = useAssessment(ID)
    await vi.waitFor(() => expect(engine.steps.value).toHaveLength(2))

    engine.jumpTo('MEM_001')
    expect(engine.currentIndex.value).toBe(1)
  })

  it('T-HU018-05 switching to the form marks it mixed and loads what the conversation saved', async () => {
    const engine = useAssessment(ID)
    await vi.waitFor(() => expect(engine.steps.value).toHaveLength(2))
    const bodies: unknown[] = []
    registerEndpoint(`${base}/mode`, { method: 'POST', handler: async (event) => {
      bodies.push(await readBody(event))
      return { id: ID, mode: 'mixed' }
    } })
    current = view('in_progress', ['DAT_001', 'MEM_001', 'MEM_002', 'X_01', 'X_02'].map(questionCode => ({ questionCode, value: 'a', state: 'answered' as const, source: 'conversation' as const })))

    expect(await engine.switchToForm()).toBe(true)

    expect(bodies).toEqual([{ mode: 'mixed' }])
    expect(engine.mode.value).toBe('mixed')
    await vi.waitFor(() => expect(Object.keys(engine.answers.value)).toHaveLength(5))
    engine.setAnswer('DAT_001', 'b')
    expect(engine.answerOf('DAT_001')?.value).toBe('b')
  })

  it('T-HU018-07 an abandoned assessment is not editable until it is resumed', async () => {
    current = view('abandoned', [{ questionCode: 'DAT_001', value: 'a', state: 'answered' }])
    registerEndpoint(`${base}/resume`, { method: 'POST', handler: () => {
      current = view('in_progress', current.answers)
      return { id: ID, status: 'in_progress' }
    } })
    const engine = useAssessment(ID)
    await vi.waitFor(() => expect(engine.status.value).toBe('abandoned'))

    expect(engine.editable.value).toBe(false)
    engine.setAnswer('DAT_001', 'b')
    expect(engine.answerOf('DAT_001')?.value).toBe('a')

    expect(await engine.resume()).toEqual({ ok: true })
    await vi.waitFor(() => expect(engine.editable.value).toBe(true))
    expect(engine.answerOf('DAT_001')?.value).toBe('a')
  })
})
