import { answerError } from './answers'

// HU025 RF-02: a confirmed deletion request anonymises the patient and removes the account.

export interface DeletionDeps {
  createRequest: (patientId: string) => Promise<string>
  anonymize: (patientId: string) => Promise<void>
  deleteAccount: (patientId: string) => Promise<void>
  completeRequest: (requestId: string) => Promise<void>
}

/** The order matters: the account goes only after its data is unlinked. */
export async function processDeletion(deps: DeletionDeps, patientId: string, body: unknown): Promise<{ deleted: true }> {
  if ((body as { confirm?: unknown } | null)?.confirm !== true) answerError(422, 'confirmation_required')

  const requestId = await deps.createRequest(patientId)
  await deps.anonymize(patientId)
  await deps.deleteAccount(patientId)
  await deps.completeRequest(requestId)
  return { deleted: true }
}

interface AnonymizeClient { rpc: (name: 'anonymize_patient', args: { patient: string }) => PromiseLike<{ error: { code?: string } | null }> }

/** One transaction in the database (`anonymize_patient`); only the service role may call it. */
export async function anonymizePatient(admin: AnonymizeClient, patientId: string): Promise<void> {
  const { error } = await admin.rpc('anonymize_patient', { patient: patientId })
  if (error) throw new Error(`anonymize_patient: ${error.code}`)
}

/** Every row, page by page: the API returns at most 1000 at a time. */
export async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null, error: unknown }>, size = 1000): Promise<T[] | null> {
  const rows: T[] = []
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1)
    if (error || !data) return null
    rows.push(...data)
    if (data.length < size) return rows
  }
}

/** Short enough lists for the address of a query. */
export function chunks<T>(items: T[], size = 100): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))
}
