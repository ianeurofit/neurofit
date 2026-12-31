<script setup lang="ts">
// HU015: the conversational assessment. One idea at a time, no question numbers; the help lines
// stay fixed once a risk was seen (HU019) and the summary is confirmed before finishing (HU018).
const props = defineProps<{ assessmentId: string }>()

const { t } = useI18n()
const localePath = useLocalePath()

const { messages, state, available, sending, error, send, loading, loadError, refresh } = useConversation(props.assessmentId)

const draft = ref('')
// HU046: speaking or writing; the form is another page.
const mode = ref<'voice' | 'text' | 'form'>('text')
const lastReply = computed(() => messages.value.findLast(message => message.role === 'assistant')?.content ?? '')
watch(mode, (value) => {
  if (value === 'form') onSwitch()
})

async function onTranscript(text: string) {
  // Kept in the box if it could not be sent.
  const sent = await send(text)
  if (!sent) draft.value = text
  return sent
}
const log = ref<HTMLElement>()
const closed = computed(() => state.value.status === 'completed')
const paused = computed(() => state.value.status === 'abandoned')
const formPath = computed(() => localePath(`/dashboard/evaluacion/${props.assessmentId}`))

const ERRORS = ['assistant_unavailable', 'invalid_key', 'assessment_closed', 'assessment_abandoned', 'invalid_message']
const errorText = computed(() => (error.value ? t(`assessment.chat.errors.${ERRORS.includes(error.value) ? error.value : 'unknown'}`) : ''))

async function onSubmit() {
  const text = draft.value
  draft.value = ''
  if (!(await send(text))) draft.value = text
}

/** Enter sends; Shift+Enter is a new line. */
function onEnter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  onSubmit()
}

async function onChangeTopic() {
  await send(t('assessment.chat.changeTopicMessage'))
}

async function onAnswerSummary(answer: 'confirm' | 'change') {
  await send(t(`assessment.chat.summary.${answer}`))
}

async function onSwitch() {
  // The form is reached even if the mode could not be noted.
  await $fetch(`/api/assessments/${props.assessmentId}/mode`, { method: 'POST', body: { mode: 'mixed' } }).catch(() => {})
  await navigateTo(formPath.value)
}

watch(() => messages.value.length, async () => {
  await nextTick()
  log.value?.lastElementChild?.scrollIntoView({ block: 'nearest' })
})
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="loading"
      class="space-y-3"
      role="status"
      :aria-label="t('assessment.chat.loading')"
    >
      <USkeleton class="h-10 w-2/3 rounded-2xl" />
      <USkeleton class="ms-auto h-10 w-1/2 rounded-2xl" />
    </div>

    <UAlert
      v-else-if="loadError"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      :title="t('assessment.chat.loadError')"
      :actions="[{ label: t('assessment.form.retry'), color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <AssessmentFinishScreen
      v-else-if="closed"
      :completed-at="null"
      :assessment-id="assessmentId"
    />

    <div
      v-else-if="paused"
      class="space-y-3"
    >
      <UAlert
        color="warning"
        variant="soft"
        icon="i-lucide-pause-circle"
        :title="t('assessment.form.abandoned.title')"
        :description="t('assessment.form.abandoned.body')"
      />
      <UButton
        :to="formPath"
        :label="t('assessment.form.abandoned.resume')"
      />
    </div>

    <template v-else>
      <AssessmentResponseModePicker v-model="mode" />

      <UProgress
        :model-value="state.percent"
        size="xs"
        :aria-label="t('assessment.chat.progress')"
      />

      <AssessmentCrisisCard
        v-if="state.crisis"
        :reason="state.crisis"
      />

      <ul
        ref="log"
        role="log"
        aria-live="polite"
        :aria-label="t('assessment.chat.log')"
        class="space-y-3"
      >
        <li
          v-if="!messages.length"
          class="text-sm text-neutral-600 dark:text-neutral-300"
        >
          {{ t('assessment.chat.empty') }}
        </li>
        <AssessmentChatMessage
          v-for="(message, index) in messages"
          :key="index"
          :role="message.role"
          :content="message.content"
        />
      </ul>

      <p
        role="status"
        class="min-h-5 text-xs text-neutral-600 dark:text-neutral-300"
      >
        {{ sending ? t('assessment.chat.typing') : '' }}
      </p>

      <UAlert
        v-if="errorText || !available"
        color="warning"
        variant="soft"
        icon="i-lucide-circle-alert"
        :title="errorText || t('assessment.chat.errors.assistant_unavailable')"
      />

      <section
        v-if="state.awaitingConfirmation && !sending"
        data-test="confirm-summary"
        aria-labelledby="chat-summary-title"
        class="rounded-2xl border border-neutral-200 p-4 dark:border-white/10"
      >
        <h2
          id="chat-summary-title"
          class="font-semibold"
        >
          {{ t('assessment.chat.summary.title') }}
        </h2>
        <p class="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
          {{ t('assessment.chat.summary.intro') }}
        </p>
        <div class="mt-3 flex flex-wrap gap-2">
          <UButton
            data-test="confirm-yes"
            :label="t('assessment.chat.summary.confirm')"
            @click="onAnswerSummary('confirm')"
          />
          <UButton
            color="neutral"
            variant="outline"
            :label="t('assessment.chat.summary.change')"
            @click="onAnswerSummary('change')"
          />
        </div>
      </section>

      <AssessmentVoiceControls
        v-if="mode === 'voice'"
        :assessment-id="assessmentId"
        :reply="lastReply"
        :disabled="sending"
        :send="onTranscript"
      />

      <form
        v-show="mode !== 'voice' || draft"
        class="flex items-end gap-2"
        @submit.prevent="onSubmit"
      >
        <UTextarea
          v-model="draft"
          data-test="chat-input"
          :rows="2"
          autoresize
          :maxlength="2000"
          class="min-w-0 flex-1"
          :aria-label="t('assessment.chat.input')"
          :placeholder="t('assessment.chat.input')"
          @keydown.enter="onEnter"
        />
        <UButton
          type="submit"
          icon="i-lucide-send"
          class="min-h-11 min-w-11 justify-center"
          :loading="sending"
          :disabled="!draft.trim()"
          :aria-label="t('assessment.chat.send')"
        />
      </form>

      <AssessmentChatActions
        :disabled="sending"
        @change-topic="onChangeTopic"
        @switch-to-form="onSwitch"
      />
      <p class="text-xs text-neutral-600 dark:text-neutral-300">
        {{ t('assessment.chat.disclaimer') }}
      </p>
    </template>
  </div>
</template>
