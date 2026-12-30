<script setup lang="ts">
import type { PublishWarning } from '#shared/utils/publish'

// HU034 CA-04: what the superuser should know before publishing, without blocking it.

defineProps<{
  warnings: Array<PublishWarning & { title: string | null, message: string }>
}>()

const { t } = useI18n()
</script>

<template>
  <section
    data-test="publish-warnings"
    aria-labelledby="publish-warnings-title"
    class="rounded-2xl border border-warning/40 bg-warning/5 p-4 sm:p-6"
  >
    <div class="flex items-start gap-3">
      <UIcon
        name="i-lucide-triangle-alert"
        class="mt-0.5 size-5 shrink-0 text-warning"
        aria-hidden="true"
      />
      <div class="min-w-0">
        <h3
          id="publish-warnings-title"
          class="font-bold"
        >
          {{ t('tests.publish.warningsTitle') }}
        </h3>
        <p class="text-sm text-neutral-600 dark:text-neutral-300">
          {{ t('tests.publish.warningsHelp') }}
        </p>
      </div>
    </div>

    <ul class="mt-4 space-y-2 ps-8">
      <li
        v-for="warning in warnings"
        :key="`${warning.sectionCode}-${warning.code}`"
        data-test="publish-warning"
        class="text-sm break-words text-neutral-700 dark:text-neutral-200"
      >
        <span class="font-mono font-semibold">{{ warning.sectionCode }}</span>
        <span v-if="warning.title"> · {{ warning.title }}</span>: {{ warning.message }}
      </li>
    </ul>
  </section>
</template>
