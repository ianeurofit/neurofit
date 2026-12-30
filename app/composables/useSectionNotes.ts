import type { SectionNote } from '#shared/types/assessment'

export type NoteStatus = 'idle' | 'saving' | 'saved' | 'error'

interface ServerError { data?: { data?: { code?: string } } }

/**
 * HU012 RF-05: the clinical notes of the evaluator, one per section, loaded to resume (CA-06)
 * and saved on demand. Never used on a page of the patient.
 */
export function useSectionNotes(assessmentId: string) {
  const base = `/api/assessments/${assessmentId}`
  const fetch = useFetch<{ notes: SectionNote[] }>(`${base}/notes`, { key: `section-notes-${assessmentId}`, default: () => ({ notes: [] }) })

  const notes = ref<Record<string, string>>({})
  const status = ref<Record<string, NoteStatus>>({})
  const errors = ref<Record<string, string>>({})

  watch(() => fetch.data.value?.notes, (loaded) => {
    notes.value = Object.fromEntries((loaded ?? []).map(item => [item.sectionId, item.note ?? '']))
  }, { immediate: true })

  const noteOf = (sectionId: string) => notes.value[sectionId] ?? ''

  function setNote(sectionId: string, value: string) {
    notes.value = { ...notes.value, [sectionId]: value }
    if (status.value[sectionId] === 'saved') status.value = { ...status.value, [sectionId]: 'idle' }
  }

  async function save(sectionId: string) {
    status.value = { ...status.value, [sectionId]: 'saving' }
    const { [sectionId]: _, ...rest } = errors.value
    errors.value = rest
    try {
      const saved = await $fetch<SectionNote>(`${base}/sections/${sectionId}/note`, { method: 'PUT', body: { note: noteOf(sectionId) } })
      notes.value = { ...notes.value, [sectionId]: saved.note ?? '' }
      status.value = { ...status.value, [sectionId]: 'saved' }
    }
    catch (error) {
      errors.value = { ...errors.value, [sectionId]: (error as ServerError).data?.data?.code ?? 'unknown' }
      status.value = { ...status.value, [sectionId]: 'error' }
    }
  }

  return { notes, status, errors, loading: computed(() => fetch.status.value === 'pending'), noteOf, setNote, save }
}
