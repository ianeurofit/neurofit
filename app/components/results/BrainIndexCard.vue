<script setup lang="ts">
import type { AlertLevel } from '#shared/types/assessment'
import type { BrainIndex } from '#shared/utils/brainIndex'
import { SUBINDICES } from '#shared/utils/scoringModel'

/**
 * HU022: the Brain Intelligence index. The number never shows without its breakdown (CA-02);
 * higher means more signals, and every level has a text and an icon besides its color.
 */
const props = withDefaults(defineProps<{
  result: BrainIndex | null
  pending?: boolean
  error?: boolean
}>(), { pending: false, error: false })

const emit = defineEmits<{ retry: [] }>()

const { t, te } = useI18n()

const LEVEL_STYLE: Record<AlertLevel, { color: 'success' | 'warning' | 'error', icon: string }> = {
  green: { color: 'success', icon: 'i-lucide-circle-check' },
  yellow: { color: 'warning', icon: 'i-lucide-triangle-alert' },
  orange: { color: 'warning', icon: 'i-lucide-octagon-alert' },
  red: { color: 'error', icon: 'i-lucide-siren' },
}

const hasBreakdown = computed(() => !!props.result && SUBINDICES.some(code => props.result!.subindices[code] !== null))

const areas = computed(() => Object.entries(props.result?.areas ?? {}).map(([code, area]) => ({
  code,
  // A replaced model may bring new areas: show the code until it is translated.
  name: te(`results.index.areas.${code}`) ? t(`results.index.areas.${code}`) : code,
  ...area,
})))

const percent = (value: number) => Math.round(value)
</script>

<template>
  <div
    v-if="pending"
    class="space-y-3"
    role="status"
    :aria-label="t('results.index.loading')"
  >
    <USkeleton class="h-24 w-full rounded-xl" />
    <USkeleton class="h-40 w-full rounded-xl" />
  </div>

  <UAlert
    v-else-if="error"
    color="error"
    variant="soft"
    icon="i-lucide-circle-alert"
    :title="t('results.index.error')"
    :actions="[{ label: t('results.index.retry'), color: 'error', variant: 'outline', onClick: () => emit('retry') }]"
  />

  <p
    v-else-if="!result || !hasBreakdown"
    data-test="empty"
    class="py-6 text-center text-sm text-neutral-600 dark:text-neutral-300"
  >
    {{ t('results.index.empty') }}
  </p>

  <section
    v-else
    class="space-y-5 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-white/10 dark:bg-ink-900"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-base font-semibold">
        {{ t('results.index.title') }}
      </h2>
      <UBadge
        v-if="result.preliminary"
        color="neutral"
        variant="subtle"
        class="rounded-full"
        :label="t('results.index.preliminary')"
      />
    </header>

    <div
      v-if="result.overall !== null && result.level"
      data-test="overall"
      class="flex flex-wrap items-center gap-3"
    >
      <p class="text-4xl font-bold tabular-nums">
        {{ percent(result.overall) }}<span class="text-base font-normal text-neutral-600 dark:text-neutral-300"> / 100</span>
      </p>
      <UBadge
        :color="LEVEL_STYLE[result.level].color"
        :icon="LEVEL_STYLE[result.level].icon"
        variant="subtle"
        class="rounded-full"
        :label="t('alerts.levelLabel', { level: t(`alerts.levels.${result.level}`) })"
      />
      <p class="w-full text-xs text-neutral-600 dark:text-neutral-300">
        {{ t('results.index.scaleHint') }}
      </p>
    </div>

    <p
      v-else
      data-test="incomplete"
      class="rounded-lg bg-neutral-50 p-3 text-sm dark:bg-white/5"
    >
      {{ t('results.index.incomplete', { percent: percent(result.completeness * 100) }) }}
    </p>

    <dl class="grid gap-3 sm:grid-cols-3">
      <div
        v-for="code in SUBINDICES"
        :key="code"
        data-test="subindex"
        class="rounded-lg bg-neutral-50 p-3 dark:bg-white/5"
      >
        <dt class="text-xs text-neutral-600 dark:text-neutral-300">
          {{ t(`results.index.subindices.${code}`) }}
        </dt>
        <dd class="text-2xl font-semibold tabular-nums">
          {{ result.subindices[code] === null ? t('results.index.noData') : percent(result.subindices[code]!) }}
        </dd>
      </div>
    </dl>

    <ul class="divide-y divide-neutral-200 dark:divide-white/10">
      <li
        v-for="area in areas"
        :key="area.code"
        data-test="area"
        class="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
      >
        <span class="min-w-0">{{ area.name }}</span>
        <span
          v-if="area.score !== null && area.level"
          class="flex items-center gap-2"
        >
          <span class="tabular-nums">{{ percent(area.score) }}</span>
          <UBadge
            :color="LEVEL_STYLE[area.level].color"
            :icon="LEVEL_STYLE[area.level].icon"
            variant="subtle"
            class="rounded-full"
            :label="t(`alerts.levels.${area.level}`)"
          />
        </span>
        <span
          v-else
          class="text-neutral-600 dark:text-neutral-300"
        >{{ t('results.index.noData') }}</span>
      </li>
    </ul>
  </section>
</template>
