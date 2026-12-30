<script setup lang="ts">
import { CONSENT_SECTIONS } from '#shared/utils/consent'
import type { ConsentBody } from '#shared/utils/consent'
import type { Locale } from '#shared/types/assessment'

/** HU002 CA-06 / CA-07: the sections of a consent text in the active language. */
defineProps<{ body: ConsentBody }>()

const { t, locale } = useI18n()
</script>

<template>
  <div class="space-y-4">
    <section
      v-for="section in CONSENT_SECTIONS"
      :key="section"
      :data-test="`consent-section-${section}`"
    >
      <h3 class="text-sm font-semibold">
        {{ t(`consent.sections.${section}`) }}
      </h3>
      <p class="mt-1 text-sm leading-relaxed text-neutral-700 dark:text-neutral-200">
        {{ localize(body[section], locale as Locale) }}
      </p>
    </section>
  </div>
</template>
