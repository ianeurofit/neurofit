import { visibleQuestions } from '#shared/utils/conditions'
import { canFinish, firstPending, sectionProgress } from '#shared/utils/progress'
import { validateAnswer } from '#shared/utils/validateAnswer'
import type { Answer, AnswerSource, AnswerValue, AssessmentMode, AssessmentStatus, AssessmentView, FormQuestion, FormSection } from '#shared/types/assessment'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'
export interface AssessmentStep { section: FormSection, questions: FormQuestion[] }

interface ServerError { data?: { data?: { code?: string, pending?: string[] } } }

/** RF-03: changes of one question within this time make a single save. */
const SAVE_DELAY = 400

/**
 * HU011: the engine of the assessment form. One section per screen with its visible questions
 * (RF-01), autosave with a 400 ms delay (RF-03), resume at the first pending question (RF-04),
 * free navigation until it is completed (RF-05) and finishing (RF-06, RF-08). Every value is
 * validated here (HU013) and again on the server. HU012: the evaluator uses the same engine.
 */
export function useAssessment(assessmentId: string) {
  const base = `/api/assessments/${assessmentId}`
  const fetch = useFetch<AssessmentView>(base, { key: `assessment-${assessmentId}` })

  const answers = ref<Record<string, Answer>>({})
  const errors = ref<Record<string, string>>({})
  const pending = ref<string[]>([])
  const status = ref<AssessmentStatus | null>(null)
  const currentIndex = ref(0)
  const saveStatus = ref<SaveStatus>('idle')
  const finishing = ref(false)
  const mode = ref<AssessmentMode | null>(null)

  const view = computed(() => fetch.data.value ?? null)
  const loading = computed(() => fetch.status.value === 'pending' || fetch.status.value === 'idle')
  const loadError = computed(() => fetch.status.value === 'error')
  /** The caller cannot see it (RLS, or 403 for a not assigned evaluator) or it does not exist. */
  const notFound = computed(() => loadError.value && [403, 404].includes(fetch.error.value?.statusCode ?? 0))
  const editable = computed(() => status.value !== null && status.value !== 'completed' && status.value !== 'abandoned')

  const questions = computed(() => view.value?.questions ?? [])
  const byCode = computed(() => new Map(questions.value.map(question => [question.code, question])))
  const answerList = computed(() => Object.values(answers.value))
  const visible = computed(() => visibleQuestions(questions.value, answerList.value))

  const steps = computed<AssessmentStep[]>(() => [...(view.value?.sections ?? [])]
    .sort((a, b) => a.position - b.position)
    .map(section => ({ section, questions: visible.value.filter(question => question.sectionId === section.id) }))
    .filter(step => step.questions.length))

  const current = computed(() => steps.value[currentIndex.value] ?? null)
  const progress = computed(() => sectionProgress(steps.value, currentIndex.value + 1))

  const stepOf = (code: string) => steps.value.findIndex(step => step.questions.some(question => question.code === code))

  // Load (and reload) the assessment: answers, status and where to resume (CA-04).
  watch(view, (loaded) => {
    if (!loaded) return
    answers.value = Object.fromEntries(loaded.answers.map(answer => [answer.questionCode, answer]))
    status.value = loaded.assessment.status
    errors.value = {}
    if (loaded.assessment.status === 'completed') {
      currentIndex.value = 0
      return
    }
    const next = firstPending(visible.value, answerList.value)
    currentIndex.value = next ? Math.max(stepOf(next), 0) : Math.max(steps.value.length - 1, 0)
  }, { immediate: true })

  // --- Saving -------------------------------------------------------------------------------

  const timers = new Map<string, { timer: ReturnType<typeof setTimeout>, body: Record<string, unknown> }>()
  const inflight = new Set<Promise<void>>()

  function settle() {
    if (timers.size || inflight.size) return
    saveStatus.value = Object.keys(errors.value).length ? 'error' : 'saved'
  }

  function setError(code: string, error: string | null) {
    const { [code]: _, ...rest } = errors.value
    errors.value = error ? { ...rest, [code]: error } : rest
  }

  function send(code: string, body: Record<string, unknown>) {
    timers.delete(code)
    const request = $fetch<{ source?: AnswerSource }>(`${base}/answers/${code}`, { method: 'PUT', body })
      .then((saved) => {
        setError(code, null)
        // HU012 CA-04: once saved, the answer carries who recorded it.
        const answer = answers.value[code]
        if (answer && saved?.source && answer.source !== saved.source) answers.value = { ...answers.value, [code]: { ...answer, source: saved.source } }
      })
      .catch((error: ServerError) => setError(code, error.data?.data?.code ?? 'unknown'))
      .finally(() => {
        inflight.delete(request)
        settle()
      })
    inflight.add(request)
  }

  function schedule(code: string, body: Record<string, unknown>) {
    const waiting = timers.get(code)
    if (waiting) clearTimeout(waiting.timer)
    saveStatus.value = 'saving'
    timers.set(code, { timer: setTimeout(() => send(code, body), SAVE_DELAY), body })
  }

  function cancel(code: string) {
    const waiting = timers.get(code)
    if (waiting) clearTimeout(waiting.timer)
    timers.delete(code)
  }

  /** Sends every waiting save now and waits for all of them. */
  async function flush() {
    for (const [code, { timer, body }] of [...timers]) {
      clearTimeout(timer)
      send(code, body)
    }
    await Promise.all([...inflight])
  }

  function resolved(code: string) {
    pending.value = pending.value.filter(item => item !== code)
  }

  /** RF-03: the answer shows at once; a valid one is saved after the delay (HU013). */
  function setAnswer(code: string, value: AnswerValue | null) {
    const question = byCode.value.get(code)
    if (!editable.value || !question) return
    answers.value = { ...answers.value, [code]: { ...answers.value[code], questionCode: code, value, state: 'answered' } }

    const check = validateAnswer(question, value)
    if (!check.ok) {
      cancel(code)
      setError(code, check.code)
      settle()
      return
    }
    setError(code, null)
    resolved(code)
    schedule(code, { value: check.value })
  }

  /** RF-07: "Prefiero no responder" resolves the question. */
  function decline(code: string) {
    const question = byCode.value.get(code)
    if (!editable.value || !question?.allowsDecline) return
    answers.value = { ...answers.value, [code]: { ...answers.value[code], questionCode: code, value: null, state: 'declined' } }
    setError(code, null)
    resolved(code)
    schedule(code, { declined: true })
  }

  const answerOf = (code: string) => answers.value[code] ?? null

  // --- Navigation ---------------------------------------------------------------------------

  /** RF-05: any section can be opened again until the assessment is completed. */
  function goTo(index: number): boolean {
    if (!editable.value || index < 0 || index >= steps.value.length) return false
    currentIndex.value = index
    return true
  }

  const next = () => goTo(currentIndex.value + 1)
  const previous = () => goTo(currentIndex.value - 1)

  /** CA-06: opens the section of a pending question. */
  function jumpTo(code: string) {
    return goTo(stepOf(code))
  }

  // --- Finishing ----------------------------------------------------------------------------

  /** RF-06 / RF-08: everything saved, nothing pending, then the server completes it. */
  async function finish(): Promise<{ ok: true } | { ok: false, pending: string[], code?: string }> {
    if (!editable.value) return { ok: false, pending: [], code: 'assessment_closed' }
    finishing.value = true
    try {
      await flush()

      const invalid = Object.keys(errors.value)
      const check = canFinish(questions.value, answerList.value)
      const missing = [...new Set([...invalid, ...(check.ok ? [] : check.pending)])]
        .sort((a, b) => questions.value.findIndex(q => q.code === a) - questions.value.findIndex(q => q.code === b))
      if (missing.length) {
        pending.value = missing
        return { ok: false, pending: missing }
      }

      await $fetch(`${base}/complete`, { method: 'POST' })
      status.value = 'completed'
      pending.value = []
      return { ok: true }
    }
    catch (error) {
      const data = (error as ServerError).data?.data
      if (data?.pending?.length) pending.value = data.pending
      if (data?.code === 'assessment_closed') status.value = 'completed'
      return { ok: false, pending: data?.pending ?? [], code: data?.code ?? 'unknown' }
    }
    finally {
      finishing.value = false
    }
  }

  // --- Conversation ---------------------------------------------------------------------------

  /** HU018 RF-05: from the conversation to the form, with what was captured there to edit. */
  async function switchToForm(): Promise<boolean> {
    try {
      await flush()
      const result = await $fetch<{ mode: AssessmentMode }>(`${base}/mode`, { method: 'POST', body: { mode: 'mixed' } })
      mode.value = result.mode
      await fetch.refresh()
      return true
    }
    catch {
      return false
    }
  }

  /** HU018 RF-06: an abandoned assessment goes on only after this. */
  async function resume(): Promise<{ ok: true } | { ok: false, code: string }> {
    try {
      await $fetch(`${base}/resume`, { method: 'POST' })
      await fetch.refresh()
      return { ok: true }
    }
    catch (error) {
      return { ok: false, code: (error as ServerError).data?.data?.code ?? 'unknown' }
    }
  }

  onScopeDispose(() => {
    for (const { timer } of timers.values()) clearTimeout(timer)
  })

  return {
    view, loading, loadError, notFound, refresh: fetch.refresh, status, editable,
    steps, current, currentIndex, progress,
    answers, errors, pending, saveStatus, finishing,
    answerOf, setAnswer, decline, goTo, next, previous, jumpTo, flush, finish,
    mode, switchToForm, resume,
  }
}
