// HU014 RF-07 / CA-06: what is left of an answer when its account is deleted (HU025 runs it).
// The person's own words go (evidence and free text) and so does who answered; the choices
// and scores stay for the aggregated statistics.

const FREE_TEXT = new Set(['open_text'])

export interface AnonymizableAnswer {
  question_type: string
  value: unknown
  evidence: string | null
  answered_by: string | null
}

export function anonymizeAnswers<T extends AnonymizableAnswer>(rows: T[]): T[] {
  return rows.map(row => ({
    ...row,
    value: FREE_TEXT.has(row.question_type) ? null : row.value,
    evidence: null,
    answered_by: null,
  }))
}

/**
 * HU025 CA-04: what goes to the AI provider carries no name, email, phone or document. A name
 * is caught after "soy / me llamo / my name is" or when the caller says which one it is; the
 * names of third parties are not detected.
 */
export function redactForLLM(text: string, names: string[] = []): string {
  const parts = names.flatMap(name => name.split(/\s+/)).filter(part => part.length > 2)
    .map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const known = parts.length ? new RegExp(`(?<![\\p{L}])(?:${parts.join('|')})(?![\\p{L}])`, 'giu') : null

  const redacted = text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[correo]')
    .replace(/\b(C\.?C\.?|T\.?I\.?|C\.?E\.?|NIT|DNI|c[eé]dula|documento|pasaporte|passport)(\s*(?:es|is|n[o°º]\.?|#|:)?\s*)(?=[A-Z]{0,3}\d)[A-Z0-9][A-Z0-9.-]{4,}/giu, '$1$2[documento]')
    // Seven digits or more, however they are grouped; an ISO date is not a phone.
    .replace(/(?<![\w-])\+?\(?\d(?:[\s().-]?\d){6,}(?![\w-])/g, found => (/^\d{4}-\d{2}-\d{2}$/.test(found) ? found : '[número]'))
    .replace(/(?<![\p{L}])([Ss]oy|[Mm]e llamo|[Mm]i nombre es|[Mm]y name is|I am|I'm)\s+\p{Lu}[\p{L}'-]+(?:\s+(?:(?:de|del|la)\s+)?\p{Lu}[\p{L}'-]+)*/gu, '$1 [nombre]')

  return known ? redacted.replace(known, '[nombre]').replace(/\[nombre\](?:\s+\[nombre\])+/g, '[nombre]') : redacted
}

export interface ExportSource {
  userId: string
  profile: Array<{ id: string }>
  consents: Array<{ patient_id: string | null }>
  assessments: Array<{ id: string, patient_id: string | null }>
  answers: Array<{ assessment_id: string }>
  results: Array<{ assessment_id: string }>
  reminders: Array<{ patient_id: string }>
  messages: Array<{ assessment_id: string }>
}

export interface ExportFile {
  exportedAt: string
  profile: ExportSource['profile'][number] | null
  consents: ExportSource['consents']
  assessments: ExportSource['assessments']
  answers: ExportSource['answers']
  results: ExportSource['results']
  reminders: ExportSource['reminders']
  messages: ExportSource['messages']
}

/** HU025 CA-01: filtered again here, so nothing of another person can slip into the file. */
export function buildExport(data: ExportSource): ExportFile {
  const own = <T extends { patient_id: string | null }>(rows: T[]) => rows.filter(row => row.patient_id === data.userId)
  const assessments = own(data.assessments)
  const ids = new Set(assessments.map(row => row.id))

  return {
    exportedAt: new Date().toISOString(),
    profile: data.profile.find(row => row.id === data.userId) ?? null,
    consents: own(data.consents),
    assessments,
    answers: data.answers.filter(row => ids.has(row.assessment_id)),
    results: data.results.filter(row => ids.has(row.assessment_id)),
    reminders: own(data.reminders),
    messages: data.messages.filter(row => ids.has(row.assessment_id)),
  }
}
