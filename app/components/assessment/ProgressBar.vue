<script setup lang="ts">
/** HU011 CA-01: "Módulo 3 de 13" and its bar. */
const props = defineProps<{ current: number, total: number, percent: number, pending?: boolean }>()

const { t } = useI18n()
</script>

<template>
  <div
    data-test="progress"
    class="space-y-2"
  >
    <USkeleton
      v-if="props.pending"
      class="h-4 w-32"
      role="status"
      :aria-label="t('assessment.form.loading')"
    />
    <p
      v-else
      class="text-sm font-semibold"
    >
      {{ t('assessment.form.module', { current, total }) }}
    </p>
    <UProgress
      :model-value="props.pending ? null : percent"
      :aria-label="t('assessment.form.progressLabel')"
      :aria-valuetext="t('assessment.form.module', { current, total })"
      size="md"
    />
  </div>
</template>
