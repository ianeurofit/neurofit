<script setup lang="ts">
import { HORIZONS } from '#shared/utils/plan'
import type { PlanGoal, PlanLocale } from '#shared/utils/plan'

/** HU023: goals at 30, 60 and 90 days, the referral and the reassessment reminders. */
const props = defineProps<{ assessmentId: string }>()

const { t, d, locale } = useI18n()
const { view, pending, failed, refresh, toggleReminder, saveGoal } = usePlan(props.assessmentId)

const lang = computed<PlanLocale>(() => (locale.value === 'en' ? 'en' : 'es'))
const horizons = computed(() => HORIZONS.map(days => ({ days, goals: view.value?.plan?.goals.filter(goal => goal.horizonDays === days) ?? [] }))
  .filter(horizon => horizon.goals.length))

const draft = ref<{ id: string, goal: string, action: string } | null>(null)
const saving = ref(false)
const editError = ref('')
const reminderError = ref(false)

function edit(goal: PlanGoal) {
  editError.value = ''
  draft.value = { id: goal.id, ...goal.text[lang.value] }
}

async function save() {
  if (!draft.value) return
  saving.value = true
  editError.value = ''
  try {
    await saveGoal(draft.value)
    draft.value = null
  }
  catch (failure) {
    const code = (failure as { data?: { data?: { code?: string } } }).data?.data?.code
    editError.value = t(code === 'diagnosis_not_allowed' ? 'results.plan.edit.diagnosis' : 'results.plan.edit.error')
  }
  finally {
    saving.value = false
  }
}

async function setReminder(id: string, enabled: boolean) {
  reminderError.value = false
  await toggleReminder(id, enabled).catch(() => {
    reminderError.value = true
  })
}
</script>

<template>
  <div
    v-if="pending && !view"
    role="status"
    :aria-label="t('results.plan.loading')"
  >
    <USkeleton class="h-40 w-full rounded-xl" />
  </div>

  <UAlert
    v-else-if="failed"
    color="error"
    variant="soft"
    icon="i-lucide-circle-alert"
    :title="t('results.plan.error')"
    :actions="[{ label: t('results.plan.retry'), color: 'error', variant: 'outline', onClick: () => { refresh() } }]"
  />

  <section
    v-else-if="view?.plan"
    class="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-white/10 dark:bg-ink-900"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-base font-semibold">
        {{ t('results.plan.title') }}
      </h2>
      <UButton
        :to="`/api/assessments/${assessmentId}/plan.pdf?lang=${lang}`"
        external
        variant="outline"
        size="sm"
        icon="i-lucide-download"
        :label="t('results.plan.download')"
      />
    </div>

    <p class="text-sm font-medium">
      {{ t(`results.plan.referral.${view.plan.referral}`) }}
    </p>
    <p
      v-if="view.plan.editedBy"
      class="text-xs text-neutral-600 dark:text-neutral-300"
    >
      {{ t('results.plan.edit.edited') }}
    </p>

    <p
      v-if="!view.plan.goals.length"
      data-test="empty"
      class="text-sm text-neutral-600 dark:text-neutral-300"
    >
      {{ t('results.plan.empty') }}
    </p>

    <div
      v-for="horizon in horizons"
      :key="horizon.days"
    >
      <h3 class="text-sm font-medium">
        {{ t('results.plan.horizon', { days: horizon.days }) }}
      </h3>
      <ul class="mt-2 space-y-2">
        <li
          v-for="goal in horizon.goals"
          :key="goal.id"
          class="rounded-lg bg-neutral-50 p-3 text-sm dark:bg-white/5"
        >
          <p class="text-xs text-neutral-600 dark:text-neutral-300">
            {{ t(`results.factors.names.${goal.factor}`) }}
          </p>

          <form
            v-if="draft && draft.id === goal.id"
            class="mt-2 space-y-2"
            @submit.prevent="save"
          >
            <UFormField :label="t('results.plan.edit.goal')">
              <UInput
                v-model="draft.goal"
                class="w-full"
                maxlength="200"
                required
              />
            </UFormField>
            <UFormField :label="t('results.plan.edit.action')">
              <UTextarea
                v-model="draft.action"
                class="w-full"
                maxlength="1000"
                autoresize
                required
              />
            </UFormField>
            <p
              v-if="editError"
              role="alert"
              class="text-error"
            >
              {{ editError }}
            </p>
            <div class="flex gap-2">
              <UButton
                type="submit"
                size="sm"
                :loading="saving"
                :label="t('results.plan.edit.save')"
              />
              <UButton
                size="sm"
                variant="ghost"
                :label="t('results.plan.edit.cancel')"
                @click="() => { draft = null }"
              />
            </div>
          </form>

          <template v-else>
            <p class="font-medium">
              {{ goal.text[lang].goal }}
            </p>
            <p class="mt-1">
              {{ goal.text[lang].action }}
            </p>
            <UButton
              v-if="view.canEdit"
              :data-test="`edit-${goal.id}`"
              class="mt-1"
              size="xs"
              variant="ghost"
              icon="i-lucide-pencil"
              :label="t('results.plan.edit.open')"
              @click="edit(goal)"
            />
          </template>
        </li>
      </ul>
    </div>

    <div v-if="view.reminders.length">
      <h3 class="text-sm font-medium">
        {{ t('results.plan.reminders.title') }}
      </h3>
      <p class="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
        {{ t('results.plan.reminders.hint') }}
      </p>
      <ul class="mt-2 space-y-2">
        <li
          v-for="reminder in view.reminders"
          :key="reminder.id"
        >
          <USwitch
            :model-value="reminder.enabled"
            :label="t('results.plan.reminders.label', { date: d(new Date(reminder.dueAt), { year: 'numeric', month: 'long', day: 'numeric' }) })"
            @update:model-value="setReminder(reminder.id, $event)"
          />
        </li>
      </ul>
      <p
        v-if="reminderError"
        role="alert"
        class="mt-2 text-sm text-error"
      >
        {{ t('results.plan.reminders.error') }}
      </p>
    </div>

    <ResultsDisclaimer />
  </section>
</template>
