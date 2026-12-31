import { describe, expect, inject, it } from 'vitest'
import { encodeWav } from '../../shared/utils/audio'
import { profileQuestions, profiles } from '../fixtures/profiles'
import { env, startPatient } from './support/world'
import { rest } from './support/supabase'

const profile = profiles.filter(item => item.expected.overall !== null)[1]!

/** Words of the patient that support the value (HU017). */
function said(code: string, value: unknown): string {
  if (typeof value === 'boolean') return value ? 'sí' : 'no'
  const question = profileQuestions.find(item => item.code === code)!
  const label = (one: unknown) => question.options.find(option => option.value === one)?.label.es ?? String(one)
  return Array.isArray(value) ? value.map(label).join(', ') : label(value)
}

describe('Test 1 by conversation', () => {
  it('T-HU037-02 spoken and written, fills the same answers and finishes', async () => {
    const { patient, assessmentId } = await startPatient()
    const chat = `/api/assessments/${assessmentId}/conversation`
    await fetch(`${inject('google')}/__script`, {
      method: 'POST',
      body: JSON.stringify({
        transcript: 'Te cuento cómo me he sentido',
        saves: profile.answers.map(answer => ({ question_code: answer.questionCode, value: answer.value, confidence: 1, evidence: said(answer.questionCode, answer.value) })),
      }),
    })

    // HU046: the consent, the recording, the words and the voice of the reply.
    expect((await patient.api('/api/consents/voice', { method: 'POST' })).status).toBe(200)
    const heard = await patient.api<{ text: string }>(`${chat}/transcriptions`, { body: encodeWav(new Float32Array(1600), 16000), type: 'audio/wav' })
    expect(heard.data.text).toBe('Te cuento cómo me he sentido')

    const first = await patient.api<{ awaitingConfirmation: boolean }>(`${chat}/messages`, { body: { message: heard.data.text, locale: 'es' } })
    expect(first.status).toBe(200)
    expect(first.data.awaitingConfirmation).toBe(true)
    const voice = await patient.api<ArrayBuffer>(`${chat}/speech`, { method: 'POST' })
    expect(voice.status).toBe(200)
    expect(Buffer.from(voice.data).subarray(0, 4).toString()).toBe('RIFF')

    const last = await patient.api<{ status: string }>(`${chat}/messages`, { body: { message: 'sí', locale: 'es' } })
    expect(last.data.status).toBe('completed')

    const stored = await rest<Array<{ value: { v: unknown } | null, question: { code: string } }>>(env,
      `/rest/v1/answers?select=value,question:questions(code)&assessment_id=eq.${assessmentId}&state=eq.answered`)
    const got = Object.fromEntries(stored.map(row => [row.question.code, row.value?.v]))
    expect(got).toEqual(Object.fromEntries(profile.answers.map(answer => [answer.questionCode, answer.value])))
  })

  it('HU019 a crisis shows the help lines and the questionnaire goes on', async () => {
    const { patient, assessmentId } = await startPatient()
    await fetch(`${inject('google')}/__script`, { method: 'POST', body: JSON.stringify({ transcript: '', saves: [] }) })

    const turn = await patient.api<{ crisis: string | null, status: string }>(`/api/assessments/${assessmentId}/conversation/messages`, { body: { message: 'Quiero quitarme la vida', locale: 'es' } })

    expect(turn.data.crisis).toBe('self_harm')
    expect(turn.data.status).toBe('in_progress')
  })
})
