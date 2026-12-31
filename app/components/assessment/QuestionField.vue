<script setup lang="ts">
import { answerErrorMessage, applyExclusive, exclusiveValues, maxLengthOf, numericRange } from '#shared/utils/validateAnswer'
import type { AnswerSource, AnswerState, AnswerValue, FormQuestion, Locale, LocalizedText } from '#shared/types/assessment'

/**
 * HU011 RF-02 / RF-09: one question with the control of its type — large buttons for choices
 * and yes/no, a slider for scales, a number field with its unit and a text area — at least
 * 44 px high, labelled and usable with the keyboard. HU013: its error under the control.
 */
const props = defineProps<{
  question: FormQuestion
  value: AnswerValue | null
  state: AnswerState | null
  error: string | null
  disabled?: boolean
  /** CA-06: marked when finishing found it pending. */
  highlighted?: boolean
  /** HU012 CA-04: who gave the answer, shown to the evaluator only. */
  source?: AnswerSource | null
}>()

const emit = defineEmits<{ answer: [value: AnswerValue | null], decline: [] }>()

const { t, locale } = useI18n()
const lang = computed(() => locale.value as Locale)

const promptId = computed(() => `prompt-${props.question.id}`)
const errorId = computed(() => `error-${props.question.id}`)
const declined = computed(() => props.state === 'declined')
const current = computed(() => (declined.value ? null : props.value))

const text = (value: unknown): string => {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'es' in value) return localize(value as LocalizedText, lang.value)
  return ''
}

interface Choice { key: string, label: string, value: AnswerValue }

/** The buttons of choice, yes/no and agreement questions. */
const choices = computed<Choice[]>(() => {
  const { type, options, config } = props.question
  if (type === 'single_choice' || type === 'multiple_choice') {
    return options.map(option => ({ key: option.value, label: localize(option.label, lang.value), value: option.value }))
  }
  if (type === 'true_false') {
    const labels = (config.labels ?? {}) as Record<string, unknown>
    return [
      { key: 'true', label: text(labels.true) || t('assessment.form.yes'), value: true },
      { key: 'false', label: text(labels.false) || t('assessment.form.no'), value: false },
    ]
  }
  if (type === 'agreement') {
    const labels = Array.isArray(config.labels) ? config.labels : []
    return [1, 2, 3, 4, 5].map(value => ({ key: String(value), label: text(labels[value - 1]) || String(value), value }))
  }
  return []
})

const isMultiple = computed(() => props.question.type === 'multiple_choice')
const selected = computed(() => (Array.isArray(current.value) ? current.value : []))
const exclusive = computed(() => exclusiveValues(props.question))

function isPressed(choice: Choice) {
  return isMultiple.value ? selected.value.includes(choice.key) : current.value === choice.value
}

/** CA-02: with "Ninguna" marked the other options are disabled. */
function isDisabled(choice: Choice) {
  if (props.disabled) return true
  return isMultiple.value && !exclusive.value.includes(choice.key) && selected.value.some(value => exclusive.value.includes(value))
}

function pick(choice: Choice) {
  if (isMultiple.value) emit('answer', applyExclusive(selected.value, choice.key, exclusive.value))
  else emit('answer', choice.value)
}

const range = computed(() => numericRange(props.question))
const scaleValue = computed(() => (typeof current.value === 'number' ? current.value : range.value.min ?? 1))
const unit = computed(() => text(props.question.config.unit))
const maxLength = computed(() => maxLengthOf(props.question))
const textValue = computed(() => (typeof current.value === 'string' ? current.value : ''))
const numberValue = computed(() => (typeof current.value === 'number' ? current.value : ''))

function onNumber(raw: string | number) {
  const number = typeof raw === 'number' ? raw : Number.parseFloat(String(raw).replace(',', '.'))
  emit('answer', raw === '' || Number.isNaN(number) ? null : number)
}

function onScale(value: number | number[] | undefined) {
  emit('answer', Array.isArray(value) ? value[0] ?? null : value ?? null)
}

function onText(value: string | number) {
  emit('answer', String(value))
}

function onDecline() {
  emit('decline')
}

const message = computed(() => {
  if (!props.error) return null
  const { key, params } = answerErrorMessage(props.error, props.question, lang.value)
  return t(key, params)
})
const describedBy = computed(() => (message.value ? errorId.value : undefined))
</script>

<template>
  <div
    :id="`question-${question.code}`"
    data-test="question-field"
    :data-code="question.code"
    class="scroll-mt-24 rounded-2xl border p-4 transition-colors sm:p-5"
    :class="highlighted ? 'border-warning-400 bg-warning-50/60 dark:border-warning-500/60 dark:bg-warning-500/10' : 'border-neutral-200 bg-white dark:border-white/10 dark:bg-ink-900'"
  >
    <div class="flex flex-wrap items-start gap-2">
      <p
        :id="promptId"
        data-test="field-prompt"
        class="min-w-0 flex-1 text-base font-medium break-words"
      >
        {{ localize(question.prompt, lang) }}
      </p>
      <UBadge
        v-if="!question.required"
        color="neutral"
        variant="subtle"
        class="rounded-full"
        :label="t('assessment.form.optional')"
      />
      <UBadge
        v-if="source"
        data-test="answer-source"
        :color="source === 'evaluator' ? 'primary' : 'neutral'"
        variant="soft"
        :icon="source === 'evaluator' ? 'i-lucide-stethoscope' : 'i-lucide-user-round'"
        class="rounded-full"
        :label="t(`assessment.evaluator.source.${source}`)"
      />
    </div>

    <!-- Choices, yes/no and agreement: large buttons. -->
    <div
      v-if="choices.length"
      :role="isMultiple ? 'group' : 'radiogroup'"
      :aria-labelledby="promptId"
      :aria-describedby="describedBy"
      class="mt-4 grid gap-2"
      :class="question.type === 'agreement' ? 'grid-cols-5' : 'grid-cols-1 sm:grid-cols-2'"
    >
      <UButton
        v-for="choice in choices"
        :key="choice.key"
        data-test="field-option"
        :data-value="choice.key"
        :role="isMultiple ? undefined : 'radio'"
        :aria-checked="isMultiple ? undefined : (isPressed(choice) ? 'true' : 'false')"
        :aria-pressed="isMultiple ? (isPressed(choice) ? 'true' : 'false') : undefined"
        :color="isPressed(choice) ? 'primary' : 'neutral'"
        :variant="isPressed(choice) ? 'solid' : 'outline'"
        :disabled="isDisabled(choice)"
        :icon="isMultiple ? (isPressed(choice) ? 'i-lucide-square-check' : 'i-lucide-square') : undefined"
        size="lg"
        class="min-h-11 w-full min-w-0 justify-start whitespace-normal text-start break-words"
        :ui="{ label: 'whitespace-normal' }"
        :class="question.type === 'agreement' ? 'justify-center text-center' : ''"
        :label="choice.label"
        @click="pick(choice)"
      />
    </div>

    <!-- Scale: a slider with its range. -->
    <div
      v-else-if="question.type === 'numeric_scale'"
      class="mt-5 space-y-2"
    >
      <USlider
        data-test="field-slider"
        :min="range.min ?? 1"
        :max="range.max ?? 10"
        :step="1"
        :model-value="scaleValue"
        :disabled="disabled"
        :aria-labelledby="promptId"
        :aria-describedby="describedBy"
        @update:model-value="onScale"
      />
      <div class="flex justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-300">
        <span>{{ text(question.config.minLabel) || range.min }}</span>
        <span
          class="font-semibold text-neutral-900 dark:text-white"
          aria-live="polite"
        >{{ typeof current === 'number' ? t('assessment.form.scaleValue', { value: current }) : t('assessment.form.noValue') }}</span>
        <span>{{ text(question.config.maxLabel) || range.max }}</span>
      </div>
    </div>

    <!-- Free number: a field with its unit. -->
    <UInput
      v-else-if="question.type === 'numeric_free'"
      data-test="field-number"
      type="number"
      inputmode="decimal"
      size="xl"
      class="mt-4 w-48 max-w-full"
      :min="range.min"
      :max="range.max"
      :model-value="numberValue"
      :disabled="disabled"
      :aria-labelledby="promptId"
      :aria-describedby="describedBy"
      :aria-invalid="message ? 'true' : undefined"
      :color="message ? 'error' : undefined"
      @update:model-value="onNumber"
    >
      <template
        v-if="unit"
        #trailing
      >
        <span class="text-sm text-neutral-600 dark:text-neutral-300">{{ unit }}</span>
      </template>
    </UInput>

    <!-- Open text. -->
    <div
      v-else-if="question.type === 'open_text'"
      class="mt-4"
    >
      <UTextarea
        data-test="field-text"
        class="w-full"
        :rows="3"
        autoresize
        :maxlength="maxLength"
        :model-value="textValue"
        :disabled="disabled"
        :aria-labelledby="promptId"
        :aria-describedby="describedBy"
        :aria-invalid="message ? 'true' : undefined"
        :color="message ? 'error' : undefined"
        @update:model-value="onText"
      />
      <p class="mt-1 text-end text-xs text-neutral-600 dark:text-neutral-300">
        {{ t('assessment.form.chars', { count: textValue.length, max: maxLength }) }}
      </p>
    </div>

    <p
      v-if="message"
      :id="errorId"
      data-test="field-error"
      role="alert"
      class="mt-2 text-sm text-error-600 dark:text-error-400"
    >
      {{ message }}
    </p>

    <div
      v-if="question.allowsDecline"
      class="mt-3"
    >
      <UButton
        data-test="field-decline"
        size="md"
        color="neutral"
        :variant="declined ? 'soft' : 'ghost'"
        :icon="declined ? 'i-lucide-check' : 'i-lucide-circle-slash'"
        class="min-h-11"
        :aria-pressed="declined ? 'true' : 'false'"
        :disabled="disabled"
        :label="t('assessment.form.decline')"
        @click="onDecline"
      />
      <p
        v-if="declined"
        class="mt-1 text-xs text-neutral-600 dark:text-neutral-300"
      >
        {{ t('assessment.form.declined') }}
      </p>
    </div>
  </div>
</template>
