<script setup lang="ts">
import { YES_NO_VALUES, isSensitive, needsExamples, normalizeHint, validateHint } from '#shared/utils/hints'
import type { HintFormState } from '#shared/utils/hints'
import type { HintStatus, QuestionOption, QuestionType } from '#shared/types/assessment'

/**
 * HU033: the conversational hint of a question — texts in es/en (tabs), example phrases for
 * scale questions, the sensitive mark and its review state. Approving is the parent's job.
 */
const props = withDefaults(defineProps<{
  code: string
  type: QuestionType
  options: QuestionOption[]
  /** Null while the question is not saved yet. */
  status?: HintStatus | null
  /** Only a saved question can have its hint approved. */
  canApprove?: boolean
  approving?: boolean
}>(), { status: null, canApprove: false, approving: false })

const hint = defineModel<HintFormState>('hint', { required: true })

const emit = defineEmits<{ approve: [] }>()

const { t, locale } = useI18n()

const LOCALES = ['es', 'en'] as const
type HintLocale = typeof LOCALES[number]

const tabs = computed(() => LOCALES.map(value => ({ value, label: t(`tests.hints.locales.${value}`) })))

const code = computed(() => props.code.trim().toUpperCase())
const scale = computed(() => needsExamples({ type: props.type, options: props.options }))
const sensitiveRequired = computed(() => isSensitive(code.value))
// HU017 CA-07: a yes/no question has no options; its phrases stand for yes, no or doubt.
const yesNo = computed(() => props.type === 'true_false')
const valueItems = computed(() => yesNo.value
  ? YES_NO_VALUES.map(value => ({ value, label: t(`tests.hints.yesNo.${value}`) }))
  : props.options.map(option => ({ value: option.value, label: localizedText(option.label, locale.value) })))

/** What the hint still needs before it can be approved, with the language of each problem. */
const issues = computed(() => validateHint({
  code: code.value,
  type: props.type,
  options: props.options,
  conversational_hint: normalizeHint(hint.value),
}).map((error) => {
  const language = LOCALES.find(item => error.field.endsWith(`.${item}`))
  const message = t(questionErrorKey(error.field, error.code))
  return { key: `${error.field}-${error.code}`, message: language ? `${t(`tests.hints.locales.${language}`)}: ${message}` : message }
}))

/** The language of a tab of UTabs. */
function localeOf(item: { value?: string | number }): HintLocale {
  return item.value === 'en' ? 'en' : 'es'
}

function setText(item: { value?: string | number }, value: string) {
  hint.value[localeOf(item)] = value
}

const examplesOf = (language: HintLocale) => hint.value.examples.filter(example => example.locale === language)

function addExample(language: HintLocale) {
  hint.value.examples.push({ text: '', locale: language, value: valueItems.value[0]?.value ?? '' })
}

function removeExample(index: number, language: HintLocale) {
  const example = examplesOf(language)[index]
  hint.value.examples = hint.value.examples.filter(item => item !== example)
}

function onApprove() {
  emit('approve')
}
</script>

<template>
  <section
    data-test="hint-editor"
    aria-labelledby="hint-editor-title"
    class="space-y-4 rounded-xl border border-neutral-200 p-4 dark:border-white/10"
  >
    <header class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h3
          id="hint-editor-title"
          class="font-semibold"
        >
          {{ t('tests.hints.title') }}
        </h3>
        <p class="text-sm text-neutral-600 dark:text-neutral-300">
          {{ t('tests.hints.help') }}
        </p>
      </div>
      <UBadge
        data-test="hint-status"
        :color="status === 'approved' ? 'success' : 'neutral'"
        variant="subtle"
        :icon="status === 'approved' ? 'i-lucide-badge-check' : 'i-lucide-pencil-line'"
        :label="t(`tests.hints.status.${status ?? 'draft'}`)"
      />
    </header>

    <UTabs
      :items="tabs"
      :unmount-on-hide="false"
      variant="link"
      class="w-full"
    >
      <template #content="{ item }">
        <div class="space-y-4 pt-3">
          <UFormField
            :name="item.value === 'es' ? 'hintEs' : 'hintEn'"
            :label="`${t('tests.hints.text')} · ${item.label}`"
            :help="t('tests.hints.textHelp')"
          >
            <UTextarea
              :model-value="hint[localeOf(item)]"
              :name="item.value === 'es' ? 'hintEs' : 'hintEn'"
              :rows="3"
              autoresize
              class="w-full"
              @update:model-value="value => setText(item, value)"
            />
          </UFormField>

          <fieldset
            v-if="valueItems.length"
            class="space-y-2"
          >
            <legend class="text-sm font-medium">
              {{ t('tests.hints.examples') }}
            </legend>
            <p class="text-xs text-neutral-600 dark:text-neutral-300">
              {{ yesNo ? t('tests.hints.examplesYesNo') : scale ? t('tests.hints.examplesRequired') : t('tests.hints.examplesHelp') }}
            </p>

            <ul class="space-y-2">
              <li
                v-for="(example, index) in examplesOf(localeOf(item))"
                :key="index"
                data-test="hint-example"
                class="flex flex-wrap items-center gap-2"
              >
                <UInput
                  v-model="example.text"
                  class="min-w-0 flex-1 basis-40"
                  :aria-label="t('tests.hints.exampleText')"
                  :placeholder="t('tests.hints.exampleText')"
                />
                <USelect
                  v-model="example.value"
                  :items="valueItems"
                  class="w-40 max-w-full"
                  :aria-label="t('tests.hints.exampleValue')"
                />
                <UButton
                  data-test="hint-remove-example"
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-x"
                  :aria-label="t('tests.hints.removeExample')"
                  @click="removeExample(index, localeOf(item))"
                />
              </li>
            </ul>

            <UButton
              :data-test="`hint-add-example-${item.value}`"
              size="sm"
              color="neutral"
              variant="outline"
              icon="i-lucide-plus"
              :label="t('tests.hints.addExample')"
              @click="addExample(localeOf(item))"
            />
          </fieldset>
        </div>
      </template>
    </UTabs>

    <div class="space-y-1">
      <USwitch
        v-model="hint.sensitive"
        data-test="hint-sensitive"
        :label="t('tests.hints.sensitive')"
        :description="t('tests.hints.sensitiveHelp')"
      />
      <p
        v-if="sensitiveRequired"
        data-test="hint-sensitive-required"
        class="text-xs text-warning-700 dark:text-warning-300"
      >
        {{ t('tests.hints.sensitiveRequired') }}
      </p>
    </div>

    <div
      v-if="issues.length"
      role="status"
      class="rounded-lg bg-neutral-50 p-3 dark:bg-white/5"
    >
      <p class="text-sm font-medium">
        {{ t('tests.hints.issuesTitle') }}
      </p>
      <ul class="mt-1 list-disc space-y-0.5 ps-5 text-sm text-neutral-700 dark:text-neutral-200">
        <li
          v-for="issue in issues"
          :key="issue.key"
          data-test="hint-issue"
        >
          {{ issue.message }}
        </li>
      </ul>
    </div>

    <div
      v-if="status === 'approved'"
      data-test="hint-approved"
      class="text-sm text-neutral-600 dark:text-neutral-300"
    >
      {{ t('tests.hints.editResets') }}
    </div>
    <div
      v-else
      class="flex flex-wrap items-center gap-3"
    >
      <UButton
        data-test="hint-approve"
        icon="i-lucide-badge-check"
        :label="t('tests.hints.approve')"
        :loading="approving"
        :disabled="!canApprove || issues.length > 0"
        @click="onApprove"
      />
      <p
        v-if="!canApprove"
        class="text-xs text-neutral-600 dark:text-neutral-300"
      >
        {{ t('tests.hints.approveHelp') }}
      </p>
    </div>
  </section>
</template>
