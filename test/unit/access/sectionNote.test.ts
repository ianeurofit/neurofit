import { describe, expect, it, vi } from 'vitest'
import { validateSectionNote, SECTION_NOTE_MAX } from '../../../shared/utils/access'
import { saveSectionNote } from '../../../server/utils/sectionNotes'
import type { SectionNoteDeps } from '../../../server/utils/sectionNotes'

function deps(extra: Partial<SectionNoteDeps> = {}) {
  const upsert = vi.fn(async (row: { note: string }) => ({ note: row.note, updated_at: '2026-11-24T10:00:00Z' }))
  const remove = vi.fn(async () => {})
  const value: SectionNoteDeps = {
    loadAssessment: async () => ({ id: 'a1', patient_id: 'p1', test_id: 't1' }),
    loadAssignments: async () => [{ evaluator_id: 'e1', patient_id: 'p1' }],
    sectionInTest: async (_testId, sectionId) => sectionId === 's1',
    upsert,
    remove,
    ...extra,
  }
  return { deps: value, upsert, remove }
}

const input = (body: unknown, userId = 'e1') => ({ assessmentId: 'a1', sectionId: 's1', body, user: { id: userId, role: 'evaluator' as const } })

async function failure(run: Promise<unknown>) {
  try {
    await run
    return null
  }
  catch (error) {
    const { statusCode, data } = error as { statusCode: number, data?: { code?: string } }
    return { statusCode, code: data?.code }
  }
}

describe('section notes (PUT /api/assessments/:id/sections/:sectionId/note)', () => {
  it('RF-05 a note is trimmed; empty means no note; longer than the limit is rejected', () => {
    expect(validateSectionNote({ note: '  Se distrae.  ' })).toEqual({ ok: true, note: 'Se distrae.' })
    expect(validateSectionNote({ note: '   ' })).toEqual({ ok: true, note: null })
    expect(validateSectionNote({ note: 'x'.repeat(SECTION_NOTE_MAX + 1) })).toEqual({ ok: false, code: 'note_too_long' })
    expect(validateSectionNote({ note: 3 })).toEqual({ ok: false, code: 'note_invalid' })
    expect(validateSectionNote(null)).toEqual({ ok: false, code: 'note_invalid' })
  })

  it('CA-05 the assigned evaluator saves the note of a section', async () => {
    const { deps: d, upsert } = deps()

    expect(await saveSectionNote(d, input({ note: ' Se distrae. ' }))).toEqual({ sectionId: 's1', note: 'Se distrae.', updatedAt: '2026-11-24T10:00:00Z' })
    expect(upsert).toHaveBeenCalledWith({ assessment_id: 'a1', section_id: 's1', evaluator_id: 'e1', note: 'Se distrae.' })
  })

  it('CA-05 an empty note deletes it', async () => {
    const { deps: d, upsert, remove } = deps()

    expect(await saveSectionNote(d, input({ note: '' }))).toEqual({ sectionId: 's1', note: null, updatedAt: null })
    expect(remove).toHaveBeenCalledWith('a1', 's1', 'e1')
    expect(upsert).not.toHaveBeenCalled()
  })

  it('CA-02 403 for an evaluator not assigned; 404 when the assessment is not visible or the section is of another test; 422 invalid', async () => {
    expect(await failure(saveSectionNote(deps().deps, input({ note: 'x' }, 'e2')))).toEqual({ statusCode: 403, code: 'patient_not_assigned' })
    expect(await failure(saveSectionNote(deps({ loadAssessment: async () => null }).deps, input({ note: 'x' })))).toEqual({ statusCode: 404, code: 'assessment_not_found' })
    expect(await failure(saveSectionNote(deps().deps, { ...input({ note: 'x' }), sectionId: 's9' }))).toEqual({ statusCode: 404, code: 'section_not_found' })
    expect(await failure(saveSectionNote(deps().deps, input({ note: 'x'.repeat(SECTION_NOTE_MAX + 1) })))).toEqual({ statusCode: 422, code: 'note_too_long' })
  })
})
