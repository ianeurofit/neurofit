<script setup lang="ts">
import type { AcceptedConsent } from '#shared/utils/consent'

/**
 * HU002 in the patient panel: whether the consent in force is accepted (CA-01, CA-04), the
 * gate to accept it, and the versions already accepted with their text (CA-07).
 */
const { t, locale } = useI18n()
const toast = useToast()
const { accepted, current, pending, isValid } = useConsent()

const gateOpen = ref(false)
const viewing = ref<AcceptedConsent | null>(null)
const viewOpen = computed({
  get: () => viewing.value !== null,
  set: (value: boolean) => {
    if (!value) viewing.value = null
  },
})

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(locale.value === 'en' ? 'en-US' : 'es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

function openGate() {
  gateOpen.value = true
}

function view(item: AcceptedConsent) {
  viewing.value = item
}

function onAccepted() {
  toast.add({ title: t('consent.panel.accepted'), color: 'success', icon: 'i-lucide-check' })
}

/** On the panel, rejecting only closes the gate: the patient is already there. */
function onRejected() {
  gateOpen.value = false
}
</script>

<template>
  <section
    aria-labelledby="consent-panel-title"
    class="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-white/10 dark:bg-ink-900"
  >
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h3
          id="consent-panel-title"
          class="font-bold"
        >
          {{ t('consent.panel.title') }}
        </h3>
        <p
          v-if="!pending && !isValid"
          class="mt-1 text-sm text-neutral-600 dark:text-neutral-300"
        >
          {{ t('consent.panel.pendingHelp') }}
        </p>
      </div>
      <USkeleton
        v-if="pending"
        class="h-6 w-28 rounded-full"
        role="status"
        :aria-label="t('consent.loading')"
      />
      <UBadge
        v-else
        data-test="consent-status"
        :color="isValid ? 'success' : 'warning'"
        variant="subtle"
        class="rounded-full"
        :icon="isValid ? 'i-lucide-badge-check' : 'i-lucide-clock'"
        :label="isValid && current ? t('consent.panel.valid', { version: current.version }) : t('consent.panel.pending')"
      />
    </div>

    <UButton
      v-if="!pending && !isValid"
      data-test="consent-open"
      class="mt-4 rounded-full"
      icon="i-lucide-file-signature"
      :label="t('consent.panel.open')"
      @click="openGate"
    />

    <h4 class="mt-6 text-sm font-semibold">
      {{ t('consent.panel.history') }}
    </h4>
    <ul
      v-if="accepted.length"
      class="mt-2 divide-y divide-neutral-200 dark:divide-white/10"
    >
      <li
        v-for="item in accepted"
        :key="item.id"
        data-test="consent-history-item"
        class="flex flex-wrap items-center justify-between gap-2 py-3"
      >
        <div class="min-w-0">
          <p class="font-mono text-sm font-semibold">
            {{ item.version }}
          </p>
          <p class="text-xs text-neutral-600 dark:text-neutral-300">
            {{ t('consent.panel.acceptedOn', { date: formatDate(item.accepted_at) }) }}
          </p>
        </div>
        <UButton
          v-if="item.body"
          data-test="consent-view"
          size="sm"
          color="neutral"
          variant="outline"
          icon="i-lucide-eye"
          :label="t('consent.panel.view')"
          @click="view(item)"
        />
      </li>
    </ul>
    <p
      v-else
      class="mt-2 text-sm text-neutral-600 dark:text-neutral-300"
    >
      {{ t('consent.panel.historyEmpty') }}
    </p>

    <AssessmentConsentGate
      v-model:open="gateOpen"
      @accepted="onAccepted"
      @rejected="onRejected"
    />

    <UModal
      v-model:open="viewOpen"
      :title="t('consent.title')"
      :description="viewing ? t('consent.panel.acceptedOn', { date: formatDate(viewing.accepted_at) }) : undefined"
      :ui="{ content: 'sm:max-w-2xl' }"
    >
      <template #body>
        <AssessmentConsentText
          v-if="viewing?.body"
          :body="viewing.body"
        />
      </template>
    </UModal>
  </section>
</template>
