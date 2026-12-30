import type { LocalizedText } from '../types/assessment'

// HU002: informed consent before evaluating.

/** RF-07: the sections every version of the text must have. */
export const CONSENT_SECTIONS = ['noDiagnosis', 'dataUse', 'aiProvider', 'rights'] as const
export type ConsentSection = typeof CONSENT_SECTIONS[number]

export type ConsentBody = Record<ConsentSection, LocalizedText>

export interface ConsentVersion { version: string, body: ConsentBody, published_at: string }
export interface AcceptedConsent { id: string, version: string, accepted_at: string, body: ConsentBody | null }

export type ConsentBodyError = { section: ConsentSection, code: 'missing_section' | 'missing_translation' }
export type ConsentBodyResult = { ok: true } | { ok: false, errors: ConsentBodyError[] }

export type ConsentRequestError = 'no_consent_version' | 'not_current_version' | 'invalid_assessment'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const filled = (value: unknown) => typeof value === 'string' && value.trim().length > 0

/** RF-01: only a consent of the version in force counts. */
export function hasValidConsent(consents: Array<{ version: string }>, currentVersion: string | null): boolean {
  return currentVersion !== null && consents.some(consent => consent.version === currentVersion)
}

/** RF-06 / RF-07: the four sections, each in es and en. */
export function validateConsentBody(body: unknown): ConsentBodyResult {
  const sections = (body && typeof body === 'object' ? body : {}) as Record<string, Partial<LocalizedText> | undefined>
  const errors: ConsentBodyError[] = []

  for (const section of CONSENT_SECTIONS) {
    const text = sections[section]
    if (!text || !filled(text.es)) errors.push({ section, code: 'missing_section' })
    else if (!filled(text.en)) errors.push({ section, code: 'missing_translation' })
  }
  return errors.length ? { ok: false, errors } : { ok: true }
}

/** RF-01: the version in force is the latest one already published. */
export function currentConsentVersion<T extends { version: string, published_at: string }>(versions: T[], now = new Date()): T | null {
  return versions
    .filter(version => new Date(version.published_at) <= now)
    .sort((a, b) => b.published_at.localeCompare(a.published_at))[0] ?? null
}

/** RF-03: what is wrong with a `POST /api/consents` body, or null. */
export function consentRequestError(body: unknown, currentVersion: string | null): ConsentRequestError | null {
  if (!currentVersion) return 'no_consent_version'
  const { version, assessmentId } = (body && typeof body === 'object' ? body : {}) as { version?: unknown, assessmentId?: unknown }
  if (version !== currentVersion) return 'not_current_version'
  if (assessmentId !== undefined && (typeof assessmentId !== 'string' || !UUID.test(assessmentId))) return 'invalid_assessment'
  return null
}
