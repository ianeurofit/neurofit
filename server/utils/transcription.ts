import { isWav, MAX_AUDIO_BYTES } from '../../shared/utils/audio'
import type { AssessmentStatus, Locale } from '../../shared/types/assessment'
import { answerError } from './answers'
import type { Transcriber } from './llm/transcribe'
import { LlmError } from './llm/types'

// HU046 RF-03: what was said, as text. The audio is never stored.

export interface TranscriptionDeps {
  /** The assessment, only if the caller may see it (RLS); null otherwise. */
  loadAssessment: (id: string) => Promise<{ status: AssessmentStatus } | null>
  hasVoiceConsent: (userId: string) => Promise<boolean>
  transcriber: () => Promise<Transcriber>
}

export interface TranscriptionInput {
  assessmentId: string
  userId: string
  audio: Uint8Array | undefined
  contentType: string
  locale: Locale
}

export async function transcribeMessage(deps: TranscriptionDeps, input: TranscriptionInput) {
  const { audio } = input
  if (!input.contentType.startsWith('audio/wav') || !audio || audio.length > MAX_AUDIO_BYTES || !isWav(audio)) answerError(422, 'invalid_audio')

  const assessment = await deps.loadAssessment(input.assessmentId)
  if (!assessment) answerError(404, 'assessment_not_found')
  if (assessment.status === 'completed') answerError(409, 'assessment_closed')
  if (assessment.status === 'abandoned') answerError(409, 'assessment_abandoned')
  // HU046 CA-06: nothing leaves without it.
  if (!(await deps.hasVoiceConsent(input.userId))) answerError(409, 'voice_consent_required')

  let text: string
  try {
    text = (await (await deps.transcriber())(audio, input.locale)).trim()
  }
  catch (error) {
    if (error instanceof LlmError) answerError(503, error.code)
    throw error
  }
  if (!text) answerError(422, 'no_speech')
  return { text: text.slice(0, 2000) }
}
