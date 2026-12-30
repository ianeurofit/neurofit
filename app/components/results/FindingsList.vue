<script setup lang="ts">
import type { AlertLevel } from '#shared/types/assessment'
import type { EvaluatorAlert } from '#shared/utils/alerts'
import { findingText, sortFindings } from '#shared/utils/findings'
import type { Audience, Finding } from '#shared/utils/findings'

/**
 * HU036 CA-03: the alerts of one or several assessments, highest level first as given, always
 * with the disclaimer of the results. HU020: below them, the findings of the domains; each alert
 * also carries the suggested action when the findings are given.
 */
const props = withDefaults(defineProps<{
  alerts: EvaluatorAlert[]
  findings?: Finding[]
  audience?: Audience
  pending?: boolean
  error?: boolean
}>(), { findings: () => [], audience: 'patient', pending: false, error: false })

const emit = defineEmits<{ retry: [] }>()

const { t, locale } = useI18n()

const LEVEL_STYLE: Record<AlertLevel, { color: 'success' | 'warning' | 'error' | 'neutral', icon: string, bar: string }> = {
  green: { color: 'success', icon: 'i-lucide-circle-check', bar: 'bg-success-500' },
  yellow: { color: 'warning', icon: 'i-lucide-triangle-alert', bar: 'bg-yellow-400' },
  orange: { color: 'warning', icon: 'i-lucide-octagon-alert', bar: 'bg-orange-500' },
  red: { color: 'error', icon: 'i-lucide-siren', bar: 'bg-error-500' },
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(locale.value === 'en' ? 'en-US' : 'es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

const domains = computed(() => sortFindings(props.findings, []).flatMap(item => (item.kind === 'finding' ? [item.finding] : [])))

function onRetry() {
  emit('retry')
}
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="pending"
      class="space-y-3"
      role="status"
      :aria-label="t('alerts.loading')"
    >
      <USkeleton
        v-for="n in 2"
        :key="n"
        class="h-16 w-full rounded-xl"
      />
    </div>

    <UAlert
      v-else-if="error"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      :title="t('alerts.error')"
      :actions="[{ label: t('alerts.retry'), color: 'error', variant: 'outline', onClick: onRetry }]"
    />

    <ul
      v-else-if="alerts.length"
      class="space-y-3"
    >
      <li
        v-for="(alert, index) in alerts"
        :key="`${alert.code}-${index}`"
        data-test="alert-item"
        :data-level="alert.level"
        class="relative flex gap-3 overflow-hidden rounded-xl border border-neutral-200 bg-white p-4 ps-5 dark:border-white/10 dark:bg-ink-900"
      >
        <span
          aria-hidden="true"
          class="absolute inset-y-0 start-0 w-1.5"
          :class="LEVEL_STYLE[alert.level].bar"
        />
        <UIcon
          :name="LEVEL_STYLE[alert.level].icon"
          class="mt-0.5 size-5 shrink-0 text-neutral-700 dark:text-neutral-200"
          aria-hidden="true"
        />
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <UBadge
              :color="LEVEL_STYLE[alert.level].color"
              variant="subtle"
              class="rounded-full"
              :label="t('alerts.levelLabel', { level: t(`alerts.levels.${alert.level}`) })"
            />
            <span
              v-if="alert.patientName"
              class="truncate text-sm font-semibold"
            >
              {{ t('alerts.patient', { name: alert.patientName }) }}
            </span>
          </div>
          <p class="text-sm text-neutral-800 dark:text-neutral-100">
            {{ localizedText(alert.message, locale) }}
          </p>
          <p
            v-if="findings.length"
            class="text-sm font-medium"
          >
            {{ t(`results.levels.action.${alert.level}`) }}
          </p>
          <p
            v-if="alert.assessedAt"
            class="text-xs text-neutral-600 dark:text-neutral-300"
          >
            {{ t('alerts.assessedAt', { date: formatDate(alert.assessedAt) }) }}
          </p>
        </div>
      </li>
    </ul>

    <div
      v-else-if="!findings.length"
      class="py-6 text-center"
    >
      <UIcon
        name="i-lucide-bell-off"
        class="mx-auto size-8 text-neutral-400"
        aria-hidden="true"
      />
      <p class="mt-3 text-sm font-medium">
        {{ t('alerts.empty') }}
      </p>
      <p class="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
        {{ t('alerts.emptyHint') }}
      </p>
    </div>

    <ul
      v-if="!pending && !error && domains.length"
      class="space-y-3"
    >
      <li
        v-for="finding in domains"
        :key="finding.domain"
        data-test="finding-item"
        class="space-y-2 rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-ink-900"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-semibold">
            {{ t(`results.index.areas.${finding.domain}`) }}
          </h3>
          <ResultsResultLevel :level="finding.level" />
        </div>
        <p class="text-sm text-neutral-800 dark:text-neutral-100">
          {{ t(findingText(finding, audience), { score: Math.round(finding.score) }) }}
        </p>
        <p
          v-if="audience === 'evaluator' && finding.evidence.length"
          class="text-xs text-neutral-600 dark:text-neutral-300"
        >
          {{ t('results.findings.evidence', { codes: finding.evidence.join(', ') }) }}
        </p>
      </li>
    </ul>

    <ResultsDisclaimer />
  </div>
</template>
