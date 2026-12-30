<script setup lang="ts">
import { ROLE_HOME } from '#shared/utils/roles'

/** HU011 CA-08: thanks, the disclaimer of every result, and the way to the results. */
defineProps<{ completedAt: string | null, assessmentId?: string }>()

const { t, locale } = useI18n()
const localePath = useLocalePath()

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(locale.value === 'en' ? 'en-US' : 'es-CO', { day: '2-digit', month: 'long', year: 'numeric' })
}
</script>

<template>
  <section
    data-test="finish-screen"
    aria-labelledby="finish-title"
    class="rounded-2xl border border-neutral-200 bg-white p-6 text-center sm:p-10 dark:border-white/10 dark:bg-ink-900"
  >
    <div class="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
      <UIcon
        name="i-lucide-party-popper"
        class="size-7"
        aria-hidden="true"
      />
    </div>
    <h2
      id="finish-title"
      class="mt-4 text-2xl font-extrabold"
    >
      {{ t('assessment.form.done.title') }}
    </h2>
    <p class="mx-auto mt-2 max-w-xl text-sm text-neutral-700 dark:text-neutral-200">
      {{ t('assessment.form.done.body') }}
    </p>
    <p
      v-if="completedAt"
      class="mt-2 text-xs text-neutral-600 dark:text-neutral-300"
    >
      {{ t('assessment.form.done.completedOn', { date: formatDate(completedAt) }) }}
    </p>
    <UButton
      v-if="assessmentId"
      data-test="see-results"
      :to="localePath(`/dashboard/resultados/${assessmentId}`)"
      icon="i-lucide-chart-column"
      size="lg"
      class="mt-6 me-2 min-h-11 rounded-full"
      :label="t('results.findings.see')"
    />
    <UButton
      :to="localePath(ROLE_HOME.user)"
      icon="i-lucide-layout-dashboard"
      size="lg"
      class="mt-6 min-h-11 rounded-full"
      :label="t('assessment.form.done.results')"
    />
    <p
      data-test="results-disclaimer"
      class="mx-auto mt-6 max-w-xl rounded-lg bg-neutral-50 p-3 text-xs text-neutral-700 dark:bg-white/5 dark:text-neutral-300"
    >
      {{ t('assessment.form.done.disclaimer') }}
    </p>
  </section>
</template>
