<script setup lang="ts">
import { ALERT_LEVELS } from '#shared/utils/alerts'
import type { QuestionRule } from '#shared/utils/scoringConfig'
import type { AlertExpression, AlertLevel, AnswerValue, LocalizedText, QuestionDirection, QuestionType } from '#shared/types/assessment'

definePageMeta({ layout: 'dashboard', titleKey: 'dashboard.titles.scoring' })

interface Row {
  id: string
  code: string
  prompt: LocalizedText
  type: QuestionType
  options: Array<{ value: string, label: LocalizedText }>
  weight: number | null
  direction: QuestionDirection
  rule: QuestionRule | null
  modelAlert: string[] | null
}
type View = { supported: false } | { supported: true, version: string, preliminary: boolean, hasDraft: boolean, questions: Row[] }
type Operator = 'none' | 'eq' | 'in' | 'gte'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const toast = useToast()
const testId = String(useRoute().params.id)

useSeoMeta({ title: () => t('scoring.title'), robots: 'noindex' })

const { data, status, error, refresh } = useFetch<View>(`/api/admin/tests/${testId}/scoring`)
const view = computed(() => (data.value?.supported ? data.value : null))

const text = (value: LocalizedText) => (locale.value === 'en' && value.en ? value.en : value.es)
const search = ref('')
const questions = computed(() => {
  const term = search.value.trim().toLowerCase()
  return (view.value?.questions ?? []).filter(row => !term || `${row.code} ${text(row.prompt)}`.toLowerCase().includes(term))
})

interface Form {
  id: string
  weight: string
  direction: QuestionDirection
  operator: Operator
  value: string
  values: string[]
  level: AlertLevel
  message: string
}
const form = ref<Form | null>(null)
const saving = ref(false)
const publishing = ref(false)
const formError = ref('')

const isNumeric = (type: QuestionType) => type === 'numeric_scale' || type === 'numeric_free'
const directionItems = computed(() => (['higher_is_risk', 'higher_is_protective', 'neutral'] as const)
  .map(value => ({ value, label: t(`scoring.directions.${value}`) })))
const levelItems = computed(() => ALERT_LEVELS.map(value => ({ value, label: t(`results.levels.${value}`) })))

function operatorItems(type: QuestionType) {
  const operators: Operator[] = type === 'open_text' ? ['none'] : isNumeric(type) ? ['none', 'eq', 'gte'] : type === 'true_false' ? ['none', 'eq'] : ['none', 'eq', 'in']
  return operators.map(value => ({ value, label: t(`scoring.operators.${value}`) }))
}

function valueItems(row: Row) {
  return row.type === 'true_false'
    ? [{ value: 'true', label: t('scoring.yes') }, { value: 'false', label: t('scoring.no') }]
    : row.options.map(option => ({ value: option.value, label: text(option.label) }))
}

function edit(row: Row) {
  formError.value = ''
  const expression = (row.rule?.expression ?? {}) as { eq?: AnswerValue, in?: AnswerValue[], gte?: number }
  const operator: Operator = !row.rule ? 'none' : expression.gte !== undefined ? 'gte' : expression.in ? 'in' : 'eq'
  form.value = {
    id: row.id,
    weight: row.weight === null ? '' : String(row.weight),
    direction: row.direction,
    operator,
    value: String(expression.gte ?? expression.eq ?? ''),
    values: (expression.in ?? []).map(String),
    level: row.rule?.level ?? 'orange',
    message: row.rule?.message.es ?? '',
  }
}

function ruleFrom(row: Row, current: Form) {
  if (current.operator === 'none') return null
  const typed = (raw: string) => (row.type === 'true_false' ? raw === 'true' : isNumeric(row.type) ? Number(raw) : raw)
  const expression = (current.operator === 'in'
    ? { code: row.code, in: current.values.map(typed) }
    : { code: row.code, [current.operator]: typed(current.value) }) as AlertExpression
  return { expression, level: current.level, message: { es: current.message } }
}

const errorCode = (failure: unknown) => (failure as { data?: { data?: { code?: string } } }).data?.data?.code
const errorText = (code: string | undefined) => t(`scoring.errors.${code ?? 'unknown'}`)

async function save(row: Row) {
  if (!form.value) return
  saving.value = true
  formError.value = ''
  try {
    const weight = String(form.value.weight).trim()
    await $fetch(`/api/admin/questions/${row.id}/scoring`, {
      method: 'PATCH',
      body: { weight: weight === '' ? null : Number(weight), direction: form.value.direction, rule: ruleFrom(row, form.value) },
    })
    form.value = null
    await refresh()
    toast.add({ title: t('scoring.saved'), color: 'success', icon: 'i-lucide-check' })
  }
  catch (failure) {
    formError.value = errorText(errorCode(failure))
  }
  finally {
    saving.value = false
  }
}

async function publish(kind: 'major' | 'minor') {
  publishing.value = true
  try {
    const { version } = await $fetch<{ version: string }>('/api/admin/scoring-models/publish', { method: 'POST', body: { kind } })
    await refresh()
    toast.add({ title: t('scoring.published', { version }), color: 'success', icon: 'i-lucide-rocket' })
  }
  catch (failure) {
    toast.add({ title: errorText(errorCode(failure)), color: 'error', icon: 'i-lucide-circle-alert' })
  }
  finally {
    publishing.value = false
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-xl font-bold">
        {{ t('scoring.title') }}
      </h2>
      <UButton
        :to="localePath(`/dashboard/tests/${testId}`)"
        variant="ghost"
        icon="i-lucide-arrow-left"
        :label="t('scoring.back')"
      />
    </div>

    <USkeleton
      v-if="status === 'pending' && !data"
      class="h-40 w-full rounded-xl"
      :aria-label="t('scoring.loading')"
    />
    <UAlert
      v-else-if="error"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      :title="t('scoring.loadError')"
      :actions="[{ label: t('scoring.retry'), color: 'error', variant: 'outline', onClick: () => { refresh() } }]"
    />
    <p
      v-else-if="!view"
      data-test="unsupported"
      class="py-8 text-center text-sm"
    >
      {{ t('scoring.unsupported') }}
    </p>

    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-ink-900">
        <div class="text-sm">
          <p class="font-medium">
            {{ t('scoring.version', { version: view.version }) }}
          </p>
          <p class="text-neutral-600 dark:text-neutral-300">
            {{ view.hasDraft ? t('scoring.pending') : t('scoring.noChanges') }}
          </p>
        </div>
        <div class="flex gap-2">
          <UButton
            data-test="publish-minor"
            :disabled="!view.hasDraft"
            :loading="publishing"
            :label="t('scoring.publishMinor')"
            @click="publish('minor')"
          />
          <UButton
            variant="outline"
            :disabled="!view.hasDraft || publishing"
            :label="t('scoring.publishMajor')"
            @click="publish('major')"
          />
        </div>
      </div>

      <UInput
        v-model="search"
        class="w-full"
        icon="i-lucide-search"
        :placeholder="t('scoring.search')"
        :aria-label="t('scoring.search')"
      />
      <p
        v-if="!questions.length"
        class="py-6 text-center text-sm"
      >
        {{ t('scoring.empty') }}
      </p>

      <ul class="space-y-2">
        <li
          v-for="row in questions"
          :key="row.id"
          class="rounded-xl border border-neutral-200 bg-white p-4 text-sm dark:border-white/10 dark:bg-ink-900"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs text-neutral-600 dark:text-neutral-300">
                {{ row.code }} · {{ t('scoring.weight') }}: {{ row.weight ?? '—' }} · {{ t(`scoring.directions.${row.direction}`) }}
              </p>
              <p class="font-medium">
                {{ text(row.prompt) }}
              </p>
              <p
                v-if="row.modelAlert && !row.rule"
                class="text-xs"
              >
                {{ t('scoring.modelAlert', { answers: row.modelAlert.join(', ') }) }}
              </p>
            </div>
            <UButton
              :data-test="`edit-${row.code}`"
              size="xs"
              variant="ghost"
              icon="i-lucide-pencil"
              :label="t('scoring.edit')"
              @click="edit(row)"
            />
          </div>

          <form
            v-if="form && form.id === row.id"
            class="mt-3 grid gap-3 sm:grid-cols-2"
            @submit.prevent="save(row)"
          >
            <UFormField :label="t('scoring.weight')">
              <UInput
                v-model="form.weight"
                type="number"
                min="0"
                step="any"
                class="w-full"
              />
            </UFormField>
            <UFormField :label="t('scoring.direction')">
              <USelect
                v-model="form.direction"
                :items="directionItems"
                class="w-full"
              />
            </UFormField>
            <UFormField :label="t('scoring.rule')">
              <USelect
                v-model="form.operator"
                :items="operatorItems(row.type)"
                class="w-full"
              />
            </UFormField>
            <template v-if="form.operator !== 'none'">
              <UFormField :label="t('scoring.value')">
                <UInput
                  v-if="isNumeric(row.type)"
                  v-model="form.value"
                  type="number"
                  step="any"
                  class="w-full"
                  required
                />
                <USelect
                  v-else-if="form.operator === 'in'"
                  v-model="form.values"
                  multiple
                  :items="valueItems(row)"
                  class="w-full"
                />
                <USelect
                  v-else
                  v-model="form.value"
                  :items="valueItems(row)"
                  class="w-full"
                />
              </UFormField>
              <UFormField :label="t('scoring.level')">
                <USelect
                  v-model="form.level"
                  :items="levelItems"
                  class="w-full"
                />
              </UFormField>
              <UFormField :label="t('scoring.message')">
                <UInput
                  v-model="form.message"
                  class="w-full"
                  maxlength="200"
                  required
                />
              </UFormField>
            </template>
            <p
              v-if="formError"
              role="alert"
              class="text-error sm:col-span-2"
            >
              {{ formError }}
            </p>
            <div class="flex gap-2 sm:col-span-2">
              <UButton
                type="submit"
                size="sm"
                :loading="saving"
                :label="t('scoring.save')"
              />
              <UButton
                size="sm"
                variant="ghost"
                :label="t('scoring.cancel')"
                @click="() => { form = null }"
              />
            </div>
          </form>
        </li>
      </ul>
    </template>
  </div>
</template>
