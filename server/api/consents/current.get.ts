import { requireRole } from '../../utils/requireRole'
import { consentError, loadCurrentConsent } from '../../utils/consents'
import { validateConsentBody } from '#shared/utils/consent'

/**
 * HU002: the text of the consent in force, in es and en (CA-06, CA-07). Any signed-in role
 * (401/403). 404 `no_consent_version` when none is published; 422 `invalid_consent_body` when
 * the text in force lacks a required section (RF-07): an incomplete text is never shown.
 */
export default defineEventHandler(async (event) => {
  await requireRole(event, ['user', 'evaluator', 'superuser'])

  const current = await loadCurrentConsent(event)
  if (!current) consentError(404, 'no_consent_version', 'No hay un consentimiento publicado')

  const check = validateConsentBody(current.body)
  if (!check.ok) {
    throw createError({ statusCode: 422, statusMessage: 'Consentimiento incompleto', data: { code: 'invalid_consent_body', errors: check.errors } })
  }

  return current
})
