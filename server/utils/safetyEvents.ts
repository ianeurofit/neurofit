import { answerError } from './answers'

// HU019 CA-02: what `PATCH /api/admin/safety-events/:id` does, apart from writing Supabase.

export interface ReviewDeps {
  /** False when the caller cannot see the alert (RLS). */
  markReviewed: (id: string, reviewerId: string, at: string) => Promise<boolean>
}

export async function reviewSafetyEvent(deps: ReviewDeps, id: string, body: unknown, reviewerId: string) {
  if ((body as { reviewed?: unknown } | null)?.reviewed !== true) answerError(422, 'invalid_review')
  if (!(await deps.markReviewed(id, reviewerId, new Date().toISOString()))) answerError(404, 'safety_event_not_found')
  return { reviewed: true }
}
