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
