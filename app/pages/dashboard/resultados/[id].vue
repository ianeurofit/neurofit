<script setup lang="ts">
import { resolveHomeRoute } from '#shared/utils/auth'

/** HU020: the results of a completed assessment (with the index of HU022 and factors of HU021). */
definePageMeta({ layout: 'dashboard', titleKey: 'dashboard.titles.evaluation' })

const { t } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const { profile } = useProfile()
const { result, pending, unavailable, failed, refresh } = useResults(String(route.params.id))

const home = computed(() => localePath(profile.value ? resolveHomeRoute(profile.value.role) : '/dashboard'))

useSeoMeta({ title: () => t('results.findings.title'), robots: 'noindex' })
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h1 class="text-xl font-bold">
        {{ t('results.findings.title') }}
      </h1>
      <UButton
        :to="home"
        variant="ghost"
        icon="i-lucide-arrow-left"
        :label="t('results.findings.back')"
      />
    </div>

    <p
      v-if="unavailable"
      data-test="unavailable"
      class="py-8 text-center text-sm"
    >
      {{ t('results.findings.unavailable') }}
    </p>

    <template v-else>
      <ResultsFindingsList
        :alerts="result?.alerts ?? []"
        :findings="result?.findings ?? []"
        :audience="result?.audience"
        :pending="pending"
        :error="failed"
        @retry="refresh()"
      />
      <template v-if="result">
        <ResultsBrainIndexCard :result="result.index" />
        <ResultsFactorsPanel
          :result="result.factors"
          :show-evidence="result.audience === 'evaluator'"
        />
        <ResultsPlanTimeline :assessment-id="String(route.params.id)" />
      </template>
    </template>
  </div>
</template>
