import { describe, expect, it } from 'vitest'
import { CONSENT_SECTIONS, consentRequestError, currentConsentVersion, hasValidConsent, validateConsentBody } from '../../../shared/utils/consent'

const text = (value: string) => ({ es: value, en: value })
const complete = { noDiagnosis: text('a'), dataUse: text('b'), aiProvider: text('c'), rights: text('d') }

describe('hasValidConsent', () => {
  it('T-HU002-01 without consents it is false', () => {
    expect(hasValidConsent([], '1.0.0')).toBe(false)
  })

  it('T-HU002-02 a consent of an older version is not valid; one of the version in force is', () => {
    expect(hasValidConsent([{ version: '0.9.0' }], '1.0.0')).toBe(false)
    expect(hasValidConsent([{ version: '0.9.0' }, { version: '1.0.0' }], '1.0.0')).toBe(true)
  })

  it('RF-01 with no version in force nobody has a valid consent', () => {
    expect(hasValidConsent([{ version: '1.0.0' }], null)).toBe(false)
  })
})

describe('validateConsentBody', () => {
  it('T-HU002-07 without the noDiagnosis section it is not valid', () => {
    const { noDiagnosis: _, ...rest } = complete
    const result = validateConsentBody(rest)

    expect(result.ok).toBe(false)
    expect(result).toEqual({ ok: false, errors: [{ section: 'noDiagnosis', code: 'missing_section' }] })
  })

  it('RF-07 the four sections in es and en are valid', () => {
    expect(validateConsentBody(complete)).toEqual({ ok: true })
    expect(CONSENT_SECTIONS).toEqual(['noDiagnosis', 'dataUse', 'aiProvider', 'rights'])
  })

  it('RF-06 a section without its English text is reported', () => {
    expect(validateConsentBody({ ...complete, rights: { es: 'd', en: ' ' } }))
      .toEqual({ ok: false, errors: [{ section: 'rights', code: 'missing_translation' }] })
    expect(validateConsentBody(null)).toEqual({ ok: false, errors: CONSENT_SECTIONS.map(section => ({ section, code: 'missing_section' })) })
  })
})

describe('currentConsentVersion', () => {
  const now = new Date('2026-11-24T12:00:00Z')

  it('RF-01 the version in force is the latest one already published', () => {
    const versions = [
      { version: '1.0.0', published_at: '2026-11-01T00:00:00Z' },
      { version: '1.1.0', published_at: '2026-11-20T00:00:00Z' },
      { version: '2.0.0', published_at: '2026-12-01T00:00:00Z' },
    ]
    expect(currentConsentVersion(versions, now)?.version).toBe('1.1.0')
    expect(currentConsentVersion([], now)).toBeNull()
  })
})

describe('consentRequestError', () => {
  it('RF-03 only the version in force can be accepted, and the assessment id must be a uuid', () => {
    expect(consentRequestError({ version: '1.0.0' }, '1.0.0')).toBeNull()
    expect(consentRequestError({ version: '1.0.0', assessmentId: '72000000-0000-0000-0000-000000000001' }, '1.0.0')).toBeNull()
    expect(consentRequestError({ version: '0.9.0' }, '1.0.0')).toBe('not_current_version')
    expect(consentRequestError({ version: '1.0.0', assessmentId: 'nope' }, '1.0.0')).toBe('invalid_assessment')
    expect(consentRequestError(null, '1.0.0')).toBe('not_current_version')
    expect(consentRequestError({ version: '1.0.0' }, null)).toBe('no_consent_version')
  })
})
