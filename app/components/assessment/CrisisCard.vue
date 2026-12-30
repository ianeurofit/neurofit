<script setup lang="ts">
import { CRISIS_REPLY, crisisResources } from '#shared/utils/safety'
import type { CrisisReason } from '#shared/utils/safety'

// HU019 CA-01: the help lines, fixed on screen while the conversation goes on. The app never
// dials: each number is a link the person taps.
const props = defineProps<{ reason: CrisisReason }>()

const { t, locale } = useI18n()
const lang = computed(() => (locale.value === 'en' ? 'en' : 'es'))
const resources = computed(() => crisisResources('CO', lang.value))
const href = (phone: string) => `tel:${phone.replace(/\s/g, '')}`
</script>

<template>
  <section
    aria-labelledby="crisis-card-title"
    aria-live="polite"
    class="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-neutral-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-neutral-100"
  >
    <h2
      id="crisis-card-title"
      class="flex items-center gap-2 font-bold"
    >
      <UIcon
        name="i-lucide-life-buoy"
        class="size-5 shrink-0"
      />
      {{ t('safety.card.title') }}
    </h2>
    <p
      class="mt-2 text-sm"
      :class="{ 'text-base font-bold': props.reason === 'acute_neuro' }"
    >
      {{ CRISIS_REPLY[props.reason][lang] }}
    </p>
    <ul class="mt-3 space-y-2">
      <li
        v-for="resource in resources"
        :key="resource.id"
        class="flex flex-wrap items-baseline justify-between gap-x-3"
      >
        <span class="text-sm">{{ resource.name }} · {{ resource.detail }}</span>
        <a
          :href="href(resource.phone)"
          class="font-bold underline underline-offset-4"
        >{{ resource.phone }}</a>
      </li>
    </ul>
    <p class="mt-3 text-xs text-neutral-600 dark:text-neutral-300">
      {{ t('safety.card.noCall') }}
    </p>
  </section>
</template>
