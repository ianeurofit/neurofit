<script setup lang="ts">
import { canFinish } from '#shared/utils/progress'
import type { FormSection, Locale } from '#shared/types/assessment'

/**
 * HU011: the assessment form, one section per screen, with autosave, free navigation, pending
 * questions on finishing and a thank-you screen. HU012 RF-01: the evaluator uses this same form
 * (with `patientId`): it shows who gave each answer and a slot under each section for the note.
 */
const props = defineProps<{
  assessmentId: string
  /** Where "Volver" goes. */
  backTo: string
  /** HU012: the evaluator answers for this patient; another patient's assessment is not shown. */
  patientId?: string
}>()

defineSlots<{ 'section-after'?: (props: { section: FormSection }) => unknown }>()

const { t, locale } = useI18n()
const localePath = useLocalePath()

const engine = useAssessment(props.assessmentId)
const {
  view, loading, loadError, status, steps, current, currentIndex, progress, answers, errors, pending, saveStatus, finishing,
} = engine

const evaluator = computed(() => Boolean(props.patientId))
/** CA-02 (HU012): the route of another patient never shows this assessment. */
const otherPatient = computed(() => evaluator.value && Boolean(view.value) && view.value!.assessment.patientId !== props.patientId)
const notFound = computed(() => engine.notFound.value || otherPatient.value)
const failed = computed(() => loadError.value || otherPatient.value)

const isLast = computed(() => currentIndex.value >= steps.value.length - 1)
const confirmOpen = ref(false)
const finishFailed = ref(false)

const questionCodes = computed(() => new Map((view.value?.questions ?? []).map(question => [question.code, question])))

/** Moving to another section puts the focus on its title, for keyboard and screen readers. */
async function focusSection() {
  await nextTick()
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    document.querySelector<HTMLElement>('[data-test="section-title"]')?.focus()
  }
}

function onNext() {
  if (engine.next()) focusSection()
}

function onPrevious() {
  if (engine.previous()) focusSection()
}

async function onJump(code: string) {
  if (!engine.jumpTo(code)) return
  await nextTick()
  if (import.meta.client) document.getElementById(`question-${code}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

/** CA-06: with something pending it shows the list; otherwise it asks to confirm. */
async function onFinish() {
  finishFailed.value = false
  await engine.flush()
  const check = canFinish(view.value?.questions ?? [], Object.values(answers.value))
  if (!check.ok || Object.keys(errors.value).length) {
    await engine.finish()
    return
  }
  confirmOpen.value = true
}

async function onConfirm() {
  const result = await engine.finish()
  confirmOpen.value = false
  if (!result.ok && !result.pending.length) finishFailed.value = true
}

function closeConfirm() {
  confirmOpen.value = false
}

/** HU018: after 30 days without activity, going on is an explicit step. */
const resuming = ref(false)
const resumeError = ref('')

async function onResume() {
  resuming.value = true
  resumeError.value = ''
  const result = await engine.resume()
  if (!result.ok) resumeError.value = t(result.code === 'consent_required' ? 'assessment.form.abandoned.consent' : 'assessment.form.abandoned.error')
  resuming.value = false
}

function onRetry() {
  engine.refresh()
}

const saveText = computed(() => t(`assessment.form.save.${saveStatus.value}`))
</script>

<template>
  <div class="space-y-6">
    <div
      v-if="loading"
      class="space-y-4"
      role="status"
      :aria-label="t('assessment.form.loading')"
    >
      <USkeleton class="h-6 w-48" />
      <USkeleton class="h-3 w-full" />
      <USkeleton
        v-for="n in 3"
        :key="n"
        class="h-32 w-full rounded-2xl"
      />
    </div>

    <div
      v-else-if="failed"
      class="space-y-4"
    >
      <UAlert
        :data-test="notFound ? 'not-found' : 'load-error'"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :title="notFound ? t('assessment.form.notFound') : t('assessment.form.error')"
        :actions="notFound ? [] : [{ label: t('assessment.form.retry'), color: 'error', variant: 'outline', onClick: onRetry }]"
      />
      <UButton
        :to="localePath(backTo)"
        color="neutral"
        variant="outline"
        icon="i-lucide-arrow-left"
        :label="t('assessment.form.back')"
      />
    </div>

    <div
      v-else-if="status === 'completed' && evaluator"
      data-test="evaluator-done"
      class="space-y-4"
    >
      <UAlert
        color="success"
        variant="soft"
        icon="i-lucide-circle-check"
        :title="t('assessment.evaluator.done.title')"
        :description="t('assessment.evaluator.done.body')"
      />
      <UButton
        :to="localePath(backTo)"
        color="neutral"
        variant="outline"
        icon="i-lucide-arrow-left"
        :label="t('assessment.evaluator.back')"
      />
    </div>

    <div
      v-else-if="status === 'abandoned'"
      data-test="abandoned"
      class="space-y-4"
    >
      <UAlert
        color="warning"
        variant="soft"
        icon="i-lucide-pause-circle"
        :title="t('assessment.form.abandoned.title')"
        :description="t('assessment.form.abandoned.body')"
      />
      <UAlert
        v-if="resumeError"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :title="resumeError"
      />
      <div class="flex flex-wrap gap-2">
        <UButton
          data-test="resume"
          size="lg"
          icon="i-lucide-play"
          class="min-h-11"
          :loading="resuming"
          :label="t('assessment.form.abandoned.resume')"
          @click="onResume"
        />
        <UButton
          :to="localePath(backTo)"
          color="neutral"
          variant="outline"
          size="lg"
          icon="i-lucide-arrow-left"
          class="min-h-11"
          :label="t('assessment.form.back')"
        />
      </div>
    </div>

    <AssessmentFinishScreen
      v-else-if="status === 'completed'"
      :completed-at="view?.assessment.completedAt ?? null"
      :assessment-id="assessmentId"
    />

    <template v-else-if="view">
      <header class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="section-eyebrow text-brand-600 dark:text-brand-400">
            {{ localize(view.test.title, locale as Locale) }}
          </p>
          <p
            data-test="save-status"
            class="flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-300"
            aria-live="polite"
          >
            <UIcon
              :name="saveStatus === 'error' ? 'i-lucide-cloud-alert' : saveStatus === 'saving' ? 'i-lucide-loader-circle' : 'i-lucide-cloud-check'"
              class="size-4"
              :class="[saveStatus === 'saving' ? 'animate-spin' : '', saveStatus === 'error' ? 'text-error-600 dark:text-error-400' : '']"
              aria-hidden="true"
            />
            {{ saveText }}
          </p>
        </div>
        <div
          v-if="evaluator"
          data-test="evaluator-banner"
          class="flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-900 dark:bg-brand-900/30 dark:text-brand-100"
        >
          <UIcon
            name="i-lucide-stethoscope"
            class="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p>{{ t('assessment.evaluator.banner') }}</p>
        </div>
        <p
          v-else
          class="text-sm text-neutral-600 dark:text-neutral-300"
        >
          {{ t('assessment.form.intro') }}
        </p>
        <UButton
          v-if="!evaluator"
          data-test="to-chat"
          :to="localePath(`/dashboard/evaluacion/conversacion/${assessmentId}`)"
          color="neutral"
          variant="outline"
          icon="i-lucide-messages-square"
          class="min-h-11"
          :label="t('assessment.chat.open')"
        />
        <AssessmentProgressBar v-bind="progress" />
      </header>

      <div
        v-if="pending.length"
        data-test="pending"
        role="alert"
        class="rounded-2xl border border-warning-300 bg-warning-50 p-4 dark:border-warning-500/40 dark:bg-warning-500/10"
      >
        <p class="font-semibold">
          {{ t('assessment.form.pendingTitle') }}
        </p>
        <p class="mt-1 text-sm text-neutral-700 dark:text-neutral-200">
          {{ t('assessment.form.pendingHelp') }}
        </p>
        <ul class="mt-3 flex flex-wrap gap-2">
          <li
            v-for="code in pending"
            :key="code"
          >
            <UButton
              data-test="pending-link"
              size="sm"
              color="warning"
              variant="outline"
              class="min-h-11 max-w-full whitespace-normal text-start"
              :aria-label="`${t('assessment.form.pendingQuestion')}: ${questionCodes.get(code) ? localize(questionCodes.get(code)!.prompt, locale as Locale) : code}`"
              @click="onJump(code)"
            >
              {{ questionCodes.get(code) ? localize(questionCodes.get(code)!.prompt, locale as Locale) : code }}
            </UButton>
          </li>
        </ul>
      </div>

      <UAlert
        v-if="finishFailed"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :title="t('assessment.form.finishError')"
      />

      <AssessmentSectionStep
        v-if="current"
        :step="current"
        :answers="answers"
        :errors="errors"
        :pending="pending"
        :show-source="evaluator"
        @answer="engine.setAnswer"
        @decline="engine.decline"
      >
        <template #after>
          <slot
            name="section-after"
            :section="current.section"
          />
        </template>
      </AssessmentSectionStep>
      <p
        v-else
        class="text-sm text-neutral-600 dark:text-neutral-300"
      >
        {{ t('assessment.form.empty') }}
      </p>

      <nav
        class="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4 dark:border-white/10"
        :aria-label="t('assessment.form.progressLabel')"
      >
        <UButton
          v-if="currentIndex > 0"
          data-test="previous"
          color="neutral"
          variant="outline"
          size="lg"
          icon="i-lucide-arrow-left"
          class="min-h-11"
          :label="t('assessment.form.previous')"
          @click="onPrevious"
        />
        <span v-else />
        <UButton
          v-if="!isLast"
          data-test="next"
          size="lg"
          trailing-icon="i-lucide-arrow-right"
          class="min-h-11"
          :label="t('assessment.form.next')"
          @click="onNext"
        />
        <UButton
          v-else
          data-test="finish"
          size="lg"
          icon="i-lucide-flag"
          class="min-h-11"
          :loading="finishing"
          :label="finishing ? t('assessment.form.finishing') : t('assessment.form.finish')"
          @click="onFinish"
        />
      </nav>
    </template>

    <UModal
      v-model:open="confirmOpen"
      :title="t('assessment.form.confirm.title')"
      :description="t('assessment.form.confirm.body')"
    >
      <template #footer>
        <div class="flex w-full flex-wrap justify-end gap-2">
          <UButton
            color="neutral"
            variant="outline"
            :label="t('assessment.form.confirm.cancel')"
            @click="closeConfirm"
          />
          <UButton
            data-test="confirm-finish"
            icon="i-lucide-flag"
            :loading="finishing"
            :label="t('assessment.form.confirm.confirm')"
            @click="onConfirm"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
