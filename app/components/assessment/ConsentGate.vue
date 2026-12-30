<script setup lang="ts">
/**
 * HU002: blocking modal before an assessment starts. It shows the consent in force; the patient
 * accepts it (CA-02, linked to `assessmentId` when given) or rejects it and goes back to the
 * panel without anything being written (CA-03).
 */
const props = defineProps<{ assessmentId?: string }>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{ accepted: [], rejected: [] }>()

const { t, locale } = useI18n()
const consent = useConsent()
const { current, pending, errorCode, accepting } = consent

const read = ref(false)
const failure = ref<string | null>(null)

watch(open, (value) => {
  if (value) {
    read.value = false
    failure.value = null
  }
})

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(locale.value === 'en' ? 'en-US' : 'es-CO', { day: '2-digit', month: 'long', year: 'numeric' })
}

async function onAccept() {
  failure.value = null
  const result = await consent.accept(props.assessmentId)
  if (!result.ok) {
    failure.value = result.code
    return
  }
  open.value = false
  emit('accepted')
}

async function onReject() {
  open.value = false
  emit('rejected')
  await consent.reject()
}

function onRetry() {
  consent.refresh()
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="t('consent.title')"
    :description="t('consent.intro')"
    :dismissible="false"
    :close="false"
    :ui="{ content: 'sm:max-w-2xl' }"
  >
    <template #body>
      <div
        v-if="pending"
        class="space-y-3"
        role="status"
        :aria-label="t('consent.loading')"
      >
        <USkeleton
          v-for="n in 4"
          :key="n"
          class="h-14 w-full rounded-lg"
        />
      </div>

      <div
        v-else-if="errorCode === 'no_consent_version'"
        class="py-6 text-center"
      >
        <UIcon
          name="i-lucide-file-clock"
          class="mx-auto size-8 text-neutral-400"
          aria-hidden="true"
        />
        <p class="mt-3 text-sm font-medium">
          {{ t('consent.empty') }}
        </p>
        <p class="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
          {{ t('consent.emptyHint') }}
        </p>
      </div>

      <UAlert
        v-else-if="errorCode || !current"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :title="t('consent.error')"
        :actions="[{ label: t('consent.retry'), color: 'error', variant: 'outline', onClick: onRetry }]"
      />

      <div
        v-else
        class="space-y-5"
      >
        <p class="text-xs text-neutral-600 dark:text-neutral-300">
          {{ t('consent.version', { version: current.version, date: formatDate(current.published_at) }) }}
        </p>
        <AssessmentConsentText :body="current.body" />
        <UCheckbox
          v-model="read"
          data-test="consent-read"
          :label="t('consent.read')"
        />
        <UAlert
          v-if="failure"
          color="error"
          variant="soft"
          icon="i-lucide-circle-alert"
          :title="t(`consent.errors.${failure}`)"
        />
      </div>
    </template>

    <template #footer>
      <div class="flex w-full flex-wrap justify-end gap-2">
        <UButton
          color="neutral"
          variant="outline"
          :label="errorCode === 'no_consent_version' ? t('consent.close') : t('consent.reject')"
          @click="onReject"
        />
        <UButton
          v-if="!errorCode"
          icon="i-lucide-check"
          :label="t('consent.accept')"
          :loading="accepting"
          :disabled="!current || !read"
          @click="onAccept"
        />
      </div>
    </template>
  </UModal>
</template>
