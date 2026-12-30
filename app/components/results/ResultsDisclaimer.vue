<script setup lang="ts">
/** HU020 CA-07: on every view that shows a result. */
const { t } = useI18n()
</script>

<template>
  <p
    data-test="results-disclaimer"
    class="rounded-lg bg-neutral-50 p-3 text-xs text-neutral-700 dark:bg-white/5 dark:text-neutral-300"
  >
    {{ t('results.disclaimer') }}
  </p>
</template>
