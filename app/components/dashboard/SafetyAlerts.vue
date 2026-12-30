<script setup lang="ts">
import type { SafetyAlert } from '#shared/utils/safety'

// HU019 CA-02: the alerts of the conversation for the team. Quiet on purpose: a list in the
// panel, without sounds, messages or calls.
const { t, locale } = useI18n()
const toast = useToast()
const { data, status, error, refresh } = useFetch<{ events: SafetyAlert[] }>('/api/admin/safety-events', { lazy: true, server: false })

const events = computed(() => data.value?.events ?? [])
const reviewing = ref<string | null>(null)
const when = (iso: string) => new Date(iso).toLocaleString(locale.value === 'en' ? 'en-US' : 'es-CO', { dateStyle: 'medium', timeStyle: 'short' })

async function review(id: string) {
  reviewing.value = id
  try {
    await $fetch(`/api/admin/safety-events/${id}`, { method: 'PATCH', body: { reviewed: true } })
    await refresh()
  }
  catch {
    toast.add({ title: t('safety.alerts.reviewError'), color: 'error' })
  }
  finally {
    reviewing.value = null
  }
}
</script>

<template>
  <section
    aria-labelledby="safety-alerts-title"
    class="rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-ink-900"
  >
    <div class="border-b border-neutral-200 px-4 py-4 sm:px-6 dark:border-white/10">
      <h3
        id="safety-alerts-title"
        class="font-bold"
      >
        {{ t('safety.alerts.title') }}
      </h3>
      <p class="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
        {{ t('safety.alerts.intro') }}
      </p>
    </div>
    <div class="px-4 py-4 sm:px-6">
      <USkeleton
        v-if="status === 'pending' || status === 'idle'"
        class="h-12 w-full"
      />
      <div
        v-else-if="error"
        class="flex flex-wrap items-center gap-3"
      >
        <p class="text-sm">
          {{ t('safety.alerts.loadError') }}
        </p>
        <UButton
          :label="t('safety.alerts.retry')"
          size="sm"
          variant="soft"
          @click="refresh()"
        />
      </div>
      <p
        v-else-if="!events.length"
        class="text-sm text-neutral-500"
      >
        {{ t('safety.alerts.empty') }}
      </p>
      <ul
        v-else
        class="divide-y divide-neutral-200 dark:divide-white/10"
      >
        <li
          v-for="item in events"
          :key="item.id"
          class="flex flex-wrap items-center justify-between gap-3 py-3"
        >
          <div class="min-w-0">
            <p class="text-sm font-semibold">
              {{ item.patientName || t('dashboard.noName') }} · {{ t(`safety.reasons.${item.reason}`) }}
            </p>
            <p class="text-xs text-neutral-500">
              {{ when(item.createdAt) }}
            </p>
          </div>
          <UBadge
            v-if="item.reviewedAt"
            color="neutral"
            variant="soft"
            :label="t('safety.alerts.reviewed')"
          />
          <UButton
            v-else
            :data-test="`review-${item.id}`"
            size="sm"
            variant="outline"
            :loading="reviewing === item.id"
            :label="t('safety.alerts.review')"
            @click="review(item.id)"
          />
        </li>
      </ul>
    </div>
  </section>
</template>
