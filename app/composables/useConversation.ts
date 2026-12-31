import type { AssessmentStatus, Locale } from '#shared/types/assessment'
import type { CrisisReason } from '#shared/utils/safety'

export interface ChatLine { role: 'user' | 'assistant', content: string }

interface Turn { crisis: CrisisReason | null, awaitingConfirmation: boolean, percent: number, status: AssessmentStatus }
interface Thread extends Turn { messages: ChatLine[], available: boolean }

/** HU015: the conversation of an assessment: load it, send a message, keep what the server says. */
export function useConversation(assessmentId: string) {
  const base = `/api/assessments/${assessmentId}`
  const { locale } = useI18n()
  const fetch = useFetch<Thread>(`${base}/conversation/messages`, { key: `conversation-${assessmentId}`, server: false })

  const messages = ref<ChatLine[]>([])
  const state = ref<Turn>({ crisis: null, awaitingConfirmation: false, percent: 0, status: 'in_progress' })
  const available = ref(true)
  const sending = ref(false)
  const error = ref('')

  watch(() => fetch.data.value, (thread) => {
    if (!thread) return
    messages.value = [...thread.messages]
    state.value = thread
    available.value = thread.available
  }, { immediate: true })

  /** False when it could not be sent: the caller keeps the text to try again. */
  async function send(text: string): Promise<boolean> {
    const message = text.trim()
    if (!message || sending.value) return false
    sending.value = true
    error.value = ''
    messages.value.push({ role: 'user', content: message })
    try {
      const turn = await $fetch<Turn & { reply: string }>(`${base}/conversation/messages`, { method: 'POST', body: { message, locale: locale.value as Locale } })
      messages.value.push({ role: 'assistant', content: turn.reply })
      state.value = turn
      return true
    }
    catch (failure) {
      messages.value.pop()
      error.value = (failure as { data?: { data?: { code?: string } } }).data?.data?.code ?? 'unknown'
      return false
    }
    finally {
      sending.value = false
    }
  }

  return {
    messages, state, available, sending, error, send,
    loading: computed(() => fetch.status.value === 'pending' || fetch.status.value === 'idle'),
    loadError: computed(() => fetch.status.value === 'error'),
    refresh: fetch.refresh,
  }
}
