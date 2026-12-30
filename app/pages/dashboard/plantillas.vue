<script setup lang="ts">
import { FACTOR_CODES } from '#shared/utils/scoringConfig'
import { HORIZONS } from '#shared/utils/plan'
import type { Horizon, PlanLocale, PlanText } from '#shared/utils/plan'
import type { FactorCode } from '#shared/utils/factors'

definePageMeta({ layout: 'dashboard', titleKey: 'dashboard.titles.templates' })

interface Row { id: string, factor: FactorCode, horizon_days: Horizon, body: Record<PlanLocale, PlanText>, status: 'draft' | 'approved' }

const { t, locale } = useI18n()
const toast = useToast()

useSeoMeta({ title: () => t('templates.title'), robots: 'noindex' })

const url = '/api/admin/recommendation-templates'
const { data, status, error, refresh } = useFetch<Row[]>(url)
const rows = computed(() => data.value ?? [])
const lang = computed<PlanLocale>(() => (locale.value === 'en' ? 'en' : 'es'))

const factorItems = computed(() => FACTOR_CODES.map(value => ({ value, label: t(`results.factors.names.${value}`) })))
const horizonItems = computed(() => HORIZONS.map(value => ({ value, label: t('results.plan.horizon', { days: value }) })))
const statusItems = computed(() => (['draft', 'approved'] as const).map(value => ({ value, label: t(`templates.status.${value}`) })))

interface Form { id: string | null, factor: FactorCode, horizonDays: Horizon, body: Record<PlanLocale, PlanText>, status: Row['status'] }
const form = ref<Form | null>(null)
const saving = ref(false)
const formError = ref('')

const blank = (): Form => ({
  id: null,
  factor: FACTOR_CODES[0]!,
  horizonDays: 30,
  body: { es: { goal: '', action: '' }, en: { goal: '', action: '' } },
  status: 'draft',
})

function open(row?: Row) {
  formError.value = ''
  form.value = row
    ? { id: row.id, factor: row.factor, horizonDays: row.horizon_days, body: { es: { ...row.body.es }, en: { ...row.body.en } }, status: row.status }
    : blank()
}

const errorCode = (failure: unknown) => (failure as { data?: { data?: { code?: string } } }).data?.data?.code

async function save() {
  if (!form.value) return
  saving.value = true
  formError.value = ''
  const { id, ...body } = form.value
  try {
    await $fetch(id ? `${url}/${id}` : url, { method: id ? 'PATCH' : 'POST', body })
    form.value = null
    await refresh()
    toast.add({ title: t('templates.saved'), color: 'success', icon: 'i-lucide-check' })
  }
  catch (failure) {
    formError.value = t(`templates.errors.${errorCode(failure) ?? 'unknown'}`)
  }
  finally {
    saving.value = false
  }
}

const removing = ref<string | null>(null)

/** The first click asks; the second one deletes. */
async function remove(row: Row) {
  if (removing.value !== row.id) {
    removing.value = row.id
    return
  }
  removing.value = null
  try {
    await $fetch(`${url}/${row.id}`, { method: 'DELETE' })
    await refresh()
  }
  catch {
    toast.add({ title: t('templates.errors.unknown'), color: 'error', icon: 'i-lucide-circle-alert' })
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="text-xl font-bold">
          {{ t('templates.title') }}
        </h2>
        <p class="text-sm text-neutral-600 dark:text-neutral-300">
          {{ t('templates.intro') }}
        </p>
      </div>
      <UButton
        data-test="new-template"
        icon="i-lucide-plus"
        :label="t('templates.new')"
        @click="open()"
      />
    </div>

    <form
      v-if="form"
      class="grid gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:grid-cols-2 dark:border-white/10 dark:bg-ink-900"
      @submit.prevent="save"
    >
      <UFormField :label="t('templates.factor')">
        <USelect
          v-model="form.factor"
          :items="factorItems"
          class="w-full"
        />
      </UFormField>
      <UFormField :label="t('templates.horizon')">
        <USelect
          v-model="form.horizonDays"
          :items="horizonItems"
          class="w-full"
        />
      </UFormField>
      <template
        v-for="code in (['es', 'en'] as const)"
        :key="code"
      >
        <UFormField :label="t(`templates.goal.${code}`)">
          <UInput
            v-model="form.body[code].goal"
            class="w-full"
            maxlength="200"
            required
          />
        </UFormField>
        <UFormField :label="t(`templates.action.${code}`)">
          <UTextarea
            v-model="form.body[code].action"
            class="w-full"
            maxlength="1000"
            autoresize
            required
          />
        </UFormField>
      </template>
      <UFormField :label="t('templates.state')">
        <USelect
          v-model="form.status"
          :items="statusItems"
          class="w-full"
        />
      </UFormField>
      <p
        v-if="formError"
        role="alert"
        class="text-sm text-error sm:col-span-2"
      >
        {{ formError }}
      </p>
      <div class="flex gap-2 sm:col-span-2">
        <UButton
          type="submit"
          :loading="saving"
          :label="t('templates.save')"
        />
        <UButton
          variant="ghost"
          :label="t('templates.cancel')"
          @click="() => { form = null }"
        />
      </div>
    </form>

    <USkeleton
      v-if="status === 'pending' && !data"
      class="h-40 w-full rounded-xl"
      :aria-label="t('templates.loading')"
    />
    <UAlert
      v-else-if="error"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      :title="t('templates.loadError')"
      :actions="[{ label: t('templates.retry'), color: 'error', variant: 'outline', onClick: () => { refresh() } }]"
    />
    <p
      v-else-if="!rows.length"
      class="py-8 text-center text-sm"
    >
      {{ t('templates.empty') }}
    </p>
    <ul
      v-else
      class="space-y-2"
    >
      <li
        v-for="row in rows"
        :key="row.id"
        class="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-4 text-sm dark:border-white/10 dark:bg-ink-900"
      >
        <div class="min-w-0 flex-1">
          <p class="text-xs text-neutral-600 dark:text-neutral-300">
            {{ t(`results.factors.names.${row.factor}`) }} · {{ t('results.plan.horizon', { days: row.horizon_days }) }} · {{ t(`templates.status.${row.status}`) }}
          </p>
          <p class="font-medium">
            {{ row.body[lang].goal }}
          </p>
          <p>{{ row.body[lang].action }}</p>
        </div>
        <div class="flex gap-1">
          <UButton
            size="xs"
            variant="ghost"
            icon="i-lucide-pencil"
            :label="t('templates.edit')"
            @click="open(row)"
          />
          <UButton
            size="xs"
            variant="ghost"
            color="error"
            icon="i-lucide-trash-2"
            :label="removing === row.id ? t('templates.confirmDelete') : t('templates.delete')"
            @click="remove(row)"
          />
        </div>
      </li>
    </ul>
  </div>
</template>
