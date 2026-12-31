<script setup lang="ts">
// HU046: a spoken conversation. One tap starts it; the assistant talks, listens, notices when the
// person is done and answers, until they end it. What was said goes out as text, through the same
// way as a written message (RF-04). The consent comes first.
import { VOICE_GREETING } from '#shared/utils/audio'

const props = defineProps<{ assessmentId: string, reply: string, disabled?: boolean, send: (text: string) => Promise<boolean> }>()

const { t, locale } = useI18n()
const recorder = useRecorder()
const speaker = useSpeaker()

const consent = useFetch<{ accepted: boolean, available: boolean }>('/api/consents/voice', { key: 'voice-consent', server: false })
const accepting = ref(false)
const failure = ref('')
const mute = ref(false)
const phase = ref<'off' | 'speaking' | 'listening' | 'thinking'>('off')
// Each conversation has its number: what was left over from an ended one does nothing.
let session = 0
let misses = 0

const ERRORS = ['voice_unavailable', 'no_speech', 'invalid_audio', 'rate_limited', 'denied', 'unsupported', 'idle']
const message = computed(() => {
  const code = recorder.status.value === 'denied' || recorder.status.value === 'unsupported' ? recorder.status.value : failure.value
  if (code === 'idle') return t('assessment.chat.voice.idle')
  return code ? t(`assessment.chat.voice.errors.${ERRORS.includes(code) ? code : 'unknown'}`) : ''
})

async function accept() {
  accepting.value = true
  failure.value = ''
  try {
    await $fetch('/api/consents/voice', { method: 'POST' })
    await consent.refresh()
  }
  catch {
    failure.value = 'unknown'
  }
  accepting.value = false
}

function end(reason = '') {
  session++
  speaker.stop()
  recorder.close()
  phase.value = 'off'
  failure.value = reason
}

async function read(current: number) {
  phase.value = 'speaking'
  const greeting = VOICE_GREETING[locale.value === 'en' ? 'en' : 'es']
  const heard = await speaker.say(`/api/assessments/${props.assessmentId}/conversation/speech`, props.reply || greeting, locale.value)
  if (current === session) mute.value = !heard
}

async function listen(current: number) {
  if (current !== session) return
  phase.value = 'listening'
  const finishTurn = () => finish(current)
  const started = await recorder.start(finishTurn, { onEnd: finishTurn, onIdle: () => end('idle') })
  if (current !== session) recorder.close()
  else if (!started) end()
}

async function finish(current: number) {
  if (current !== session || phase.value !== 'listening') return
  phase.value = 'thinking'
  const audio = await recorder.stop()
  if (current !== session) return
  if (!audio) return end('invalid_audio')

  let text: string
  try {
    ({ text } = await $fetch<{ text: string }>(`/api/assessments/${props.assessmentId}/conversation/transcriptions`, {
      method: 'POST', body: audio, query: { locale: locale.value }, headers: { 'content-type': 'audio/wav' },
    }))
  }
  catch (error) {
    const code = (error as { data?: { data?: { code?: string } } }).data?.data?.code ?? 'unknown'
    // A cough or a noise: listen again, but not for ever.
    if (code === 'no_speech' && ++misses < 3) return listen(current)
    if (current === session) end(code)
    return
  }
  if (current !== session) return
  misses = 0
  if (!(await props.send(text))) return end()
  await nextTick()
  if (current !== session) return
  await read(current)
  await listen(current)
}

async function begin() {
  const current = ++session
  misses = 0
  failure.value = ''
  // From the tap, or the browser will not play anything.
  if (typeof AudioContext !== 'undefined') audioContext()
  await read(current)
  await listen(current)
}

onBeforeUnmount(() => end())
</script>

<template>
  <div class="space-y-3">
    <div
      v-if="consent.status.value === 'pending' || consent.status.value === 'idle'"
      role="status"
      :aria-label="t('assessment.chat.voice.loading')"
    >
      <USkeleton class="h-14 w-full rounded-2xl" />
    </div>

    <UAlert
      v-else-if="consent.error.value || !consent.data.value?.available"
      color="warning"
      variant="soft"
      icon="i-lucide-mic-off"
      :title="t('assessment.chat.voice.errors.voice_unavailable')"
    />

    <section
      v-else-if="!consent.data.value.accepted"
      data-test="voice-consent"
      aria-labelledby="voice-consent-title"
      class="rounded-2xl border border-neutral-200 p-4 dark:border-white/10"
    >
      <h2
        id="voice-consent-title"
        class="font-semibold"
      >
        {{ t('assessment.chat.voice.consent.title') }}
      </h2>
      <p class="mt-2 text-sm text-neutral-700 dark:text-neutral-200">
        {{ t('assessment.chat.voice.consent.body') }}
      </p>
      <UButton
        data-test="accept-voice"
        class="mt-3 min-h-11"
        :loading="accepting"
        :label="t('assessment.chat.voice.consent.accept')"
        @click="accept"
      />
    </section>

    <UButton
      v-else-if="phase === 'off'"
      data-test="start-voice"
      block
      size="xl"
      class="min-h-16 rounded-2xl"
      icon="i-lucide-mic"
      :disabled="disabled"
      :label="t('assessment.chat.voice.start')"
      @click="begin"
    />

    <div
      v-else
      class="space-y-3 rounded-2xl border border-neutral-200 p-4 text-center dark:border-white/10"
    >
      <p
        role="status"
        data-test="voice-phase"
        class="flex items-center justify-center gap-2 text-lg font-semibold"
      >
        <UIcon
          :name="phase === 'listening' ? 'i-lucide-mic' : phase === 'speaking' ? 'i-lucide-volume-2' : 'i-lucide-loader-circle'"
          class="size-6 text-primary"
          :class="phase === 'thinking' ? 'animate-spin' : 'animate-pulse'"
        />
        {{ t(`assessment.chat.voice.${phase}`) }}
      </p>
      <div class="flex flex-wrap justify-center gap-2">
        <UButton
          v-if="phase === 'speaking'"
          data-test="interrupt"
          color="neutral"
          variant="outline"
          icon="i-lucide-hand"
          class="min-h-11"
          :label="t('assessment.chat.voice.interrupt')"
          @click="speaker.stop()"
        />
        <UButton
          v-if="phase === 'listening'"
          data-test="done"
          variant="outline"
          icon="i-lucide-check"
          class="min-h-11"
          :label="t('assessment.chat.voice.done')"
          @click="finish(session)"
        />
        <UButton
          data-test="end-voice"
          color="error"
          variant="soft"
          icon="i-lucide-phone-off"
          class="min-h-11"
          :label="t('assessment.chat.voice.end')"
          @click="end()"
        />
      </div>
    </div>

    <p
      v-if="mute && phase !== 'off'"
      role="status"
      class="text-sm text-warning"
    >
      {{ t('assessment.chat.voice.mute') }}
    </p>

    <p
      v-if="message"
      role="alert"
      class="text-sm text-error"
    >
      {{ message }}
    </p>
  </div>
</template>
