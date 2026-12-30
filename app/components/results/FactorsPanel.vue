<script setup lang="ts">
import type { FactorGroup, FactorLevel, RiskFactors } from '#shared/utils/factors'

/** HU021: current cognitive signals and future risk, in separate blocks (CA-03). */
withDefaults(defineProps<{
  result: RiskFactors | null
  showEvidence?: boolean
  pending?: boolean
  error?: boolean
}>(), { showEvidence: false, pending: false, error: false })

const emit = defineEmits<{ retry: [] }>()

const { t } = useI18n()

const GROUPS: FactorGroup[] = ['modifiable', 'non_modifiable', 'protective']
// The bars say how much of the factor is there; protective ones are good news.
const LEVEL_ICON: Record<FactorLevel, string> = { low: 'i-lucide-signal-low', medium: 'i-lucide-signal-medium', high: 'i-lucide-signal-high' }
</script>

<template>
  <div
    v-if="pending"
    role="status"
    :aria-label="t('results.factors.loading')"
  >
    <USkeleton class="h-40 w-full rounded-xl" />
  </div>

  <UAlert
    v-else-if="error"
    color="error"
    variant="soft"
    icon="i-lucide-circle-alert"
    :title="t('results.factors.error')"
    :actions="[{ label: t('results.factors.retry'), color: 'error', variant: 'outline', onClick: () => emit('retry') }]"
  />

  <p
    v-else-if="!result"
    data-test="empty"
    class="py-6 text-center text-sm text-neutral-600 dark:text-neutral-300"
  >
    {{ t('results.factors.empty') }}
  </p>

  <div
    v-else
    class="space-y-5"
  >
    <section
      data-test="signals"
      class="rounded-xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-white/10 dark:bg-ink-900"
    >
      <h2 class="text-base font-semibold">
        {{ t('results.factors.signals') }}
      </h2>
      <ul class="mt-3 divide-y divide-neutral-200 dark:divide-white/10">
        <li
          v-for="signal in result.cognitive_signals"
          :key="signal.area"
          class="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
        >
          <span>{{ t(`results.index.areas.${signal.area}`) }}</span>
          <span>{{ signal.level ? t(`alerts.levels.${signal.level}`) : t('results.index.noData') }}</span>
        </li>
      </ul>
    </section>

    <section
      data-test="future-risk"
      class="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-white/10 dark:bg-ink-900"
    >
      <h2 class="text-base font-semibold">
        {{ t('results.factors.futureRisk') }}
      </h2>
      <div
        v-for="group in GROUPS"
        :key="group"
      >
        <h3 class="text-sm font-medium">
          {{ t(`results.factors.groups.${group}`) }}
        </h3>
        <p
          v-if="!result.future_risk[group].length"
          class="mt-1 text-sm text-neutral-600 dark:text-neutral-300"
        >
          {{ t('results.factors.none') }}
        </p>
        <ul
          v-else
          class="mt-2 space-y-2"
        >
          <li
            v-for="factor in result.future_risk[group]"
            :key="factor.code"
            class="rounded-lg bg-neutral-50 p-3 text-sm dark:bg-white/5"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-medium">{{ t(`results.factors.names.${factor.code}`) }}</span>
              <span class="flex items-center gap-1">
                <UIcon
                  :name="LEVEL_ICON[factor.level]"
                  class="size-4"
                  aria-hidden="true"
                />
                {{ t(`results.factors.levels.${factor.level}`) }}
              </span>
            </div>
            <p
              v-if="factor.code === 'medication_review'"
              class="mt-1 text-neutral-600 dark:text-neutral-300"
            >
              {{ t('results.factors.medicationNote') }}
            </p>
            <p
              v-if="showEvidence"
              class="mt-1 text-xs text-neutral-600 dark:text-neutral-300"
            >
              {{ t('results.factors.evidence', { codes: factor.evidence.join(', ') }) }}
            </p>
          </li>
        </ul>
      </div>

      <div
        v-if="result.future_risk.informative.length"
        data-test="informative"
      >
        <h3 class="text-sm font-medium">
          {{ t('results.factors.informative') }}
        </h3>
        <p class="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
          {{ t('results.factors.informativeNote') }}
        </p>
        <ul class="mt-2 space-y-1 text-sm">
          <li
            v-for="item in result.future_risk.informative"
            :key="item.code"
          >
            {{ t(`results.factors.readings.${item.code}`) }}: {{ item.value }}
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
