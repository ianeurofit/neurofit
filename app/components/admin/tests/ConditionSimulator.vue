<script setup lang="ts">
import { visibleQuestions } from '#shared/utils/conditions'
import { answerErrorMessage, applyExclusive, maxLengthOf, validateAnswer } from '#shared/utils/validateAnswer'
import type { Locale, Answer, AnswerValue, QuestionDetail, SectionSummary } from '#shared/types/assessment'

/**
 * HU032: answers the questionnaire as a person would, without saving anything, to see which
 * questions each answer shows or hides (with auto-animate) and how "Ninguna" behaves.
 */
const props = defineProps<{
  sections: SectionSummary[]
  questions: QuestionDetail[]
}>()

const { t, locale } = useI18n()

const answers = ref<Record<string, AnswerValue>>({})
/** HU013: what was typed in number and text fields, to show why it is not a valid answer. */
const typed = ref<Record<string, unknown>>({})

const answerList = computed<Answer[]>(() => Object.entries(answers.value)
  .map(([questionCode, value]) => ({ questionCode, value, state: 'answered' })))

const ordered = computed(() => [...props.sections]
  .sort((a, b) => a.position - b.position)
  .flatMap(section => props.questions
    .filter(question => question.section_id === section.id)
    .sort((a, b) => a.position - b.position))
  .map(question => ({ ...question, dependsOn: question.depends_on })))

const visible = computed(() => visibleQuestions(ordered.value, answerList.value))
const visibleIds = computed(() => new Set(visible.value.map(question => question.id)))
const total = computed(() => ordered.value.filter(question => question.active).length)

const groups = computed(() => [...props.sections]
  .sort((a, b) => a.position - b.position)
  .map(section => ({ section, questions: visible.value.filter(question => question.section_id === section.id) })))

interface Choice { value: string, label: string, answer: AnswerValue }

function choices(question: QuestionDetail): Choice[] {
  if (question.type === 'true_false') {
    return [
      { value: 'true', label: t('tests.questions.condition.yes'), answer: true },
      { value: 'false', label: t('tests.questions.condition.no'), answer: false },
    ]
  }
  return question.options.map(option => ({ value: option.value, label: localizedText(option.label, locale.value), answer: option.value }))
}

const isChoice = (question: QuestionDetail) => ['true_false', 'single_choice', 'multiple_choice'].includes(question.type)

function exclusiveOf(question: QuestionDetail): string[] {
  const configured = question.config.exclusiveValues
  return Array.isArray(configured)
    ? configured.map(String)
    : question.options.filter(option => option.isExclusive).map(option => option.value)
}

function selected(question: QuestionDetail): string[] {
  const value = answers.value[question.code]
  return Array.isArray(value) ? value : []
}

function pressed(question: QuestionDetail, choice: Choice) {
  if (question.type === 'multiple_choice') return selected(question).includes(choice.value)
  return answers.value[question.code] === choice.answer
}

/** CA-04: with an exclusive option marked, the other options are disabled. */
function disabled(question: QuestionDetail, choice: Choice) {
  if (question.type !== 'multiple_choice') return false
  const exclusive = exclusiveOf(question)
  return !exclusive.includes(choice.value) && selected(question).some(value => exclusive.includes(value))
}

function setAnswer(code: string, value: AnswerValue | null) {
  const empty = value === null || (Array.isArray(value) && !value.length)
  answers.value = Object.fromEntries([
    ...Object.entries(answers.value).filter(([key]) => key !== code),
    ...(empty ? [] : [[code, value] as const]),
  ])
}

function pick(question: QuestionDetail, choice: Choice) {
  if (question.type === 'multiple_choice') {
    setAnswer(question.code, applyExclusive(selected(question), choice.value, exclusiveOf(question)))
    return
  }
  setAnswer(question.code, pressed(question, choice) ? null : choice.answer)
}

function setNumber(code: string, raw: string | number) {
  const number = typeof raw === 'number' ? raw : Number.parseFloat(String(raw).replace(',', '.'))
  const value = raw === '' || Number.isNaN(number) ? null : number
  typed.value = { ...typed.value, [code]: value }
  setAnswer(code, value)
}

function setText(code: string, raw: string) {
  typed.value = { ...typed.value, [code]: raw }
}

function textOf(code: string) {
  const value = typed.value[code]
  return typeof value === 'string' ? value : ''
}

/**
 * HU013: the message under a number or text control, from the same validation the server runs.
 * The simulator never requires an answer.
 */
function errorOf(question: QuestionDetail): string | null {
  if (!(question.code in typed.value)) return null
  const result = validateAnswer({ ...question, required: false }, typed.value[question.code])
  if (result.ok) return null
  const { key, params } = answerErrorMessage(result.code, question, locale.value as Locale)
  return t(key, params)
}

const errorId = (question: QuestionDetail) => `sim-error-${question.id}`

function numberOf(code: string) {
  const value = answers.value[code]
  return typeof value === 'number' ? value : ''
}

function reset() {
  answers.value = {}
  typed.value = {}
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p
        data-test="sim-count"
        class="text-sm font-medium"
        role="status"
      >
        {{ t('tests.questions.simulator.count', { visible: visible.length, total }) }}
      </p>
      <UButton
        data-test="sim-reset"
        size="sm"
        color="neutral"
        variant="outline"
        icon="i-lucide-rotate-ccw"
        :label="t('tests.questions.simulator.reset')"
        @click="reset"
      />
    </div>

    <section
      v-for="group in groups"
      :key="group.section.id"
      :aria-labelledby="`sim-section-${group.section.id}`"
    >
      <h4
        :id="`sim-section-${group.section.id}`"
        class="text-sm font-semibold break-words"
      >
        {{ group.section.position }} · {{ localizedText(group.section.title, locale) }}
      </h4>

      <ul
        v-auto-animate
        class="mt-3 space-y-3"
      >
        <li
          v-for="question in group.questions"
          :key="question.id"
          data-test="sim-question"
          :data-code="question.code"
          class="rounded-xl border border-neutral-200 p-3 dark:border-white/10"
        >
          <p class="font-mono text-xs break-all text-neutral-500 dark:text-neutral-400">
            {{ question.code }}
          </p>
          <p
            :id="`sim-prompt-${question.id}`"
            class="mt-1 text-sm break-words"
          >
            {{ localizedText(question.prompt, locale) }}
          </p>

          <div
            v-if="isChoice(question)"
            class="mt-3 flex flex-wrap gap-2"
            role="group"
            :aria-labelledby="`sim-prompt-${question.id}`"
          >
            <UButton
              v-for="choice in choices(question)"
              :key="choice.value"
              data-test="sim-option"
              :data-value="choice.value"
              size="xs"
              :color="pressed(question, choice) ? 'primary' : 'neutral'"
              :variant="pressed(question, choice) ? 'solid' : 'outline'"
              :aria-pressed="pressed(question, choice) ? 'true' : 'false'"
              :disabled="disabled(question, choice)"
              :label="choice.label"
              class="max-w-full whitespace-normal text-start"
              @click="pick(question, choice)"
            />
          </div>

          <UInput
            v-else-if="question.type !== 'open_text'"
            data-test="sim-number"
            class="mt-3 w-40 max-w-full"
            type="number"
            inputmode="decimal"
            :aria-label="t('tests.questions.simulator.number', { code: question.code })"
            :aria-invalid="errorOf(question) ? 'true' : undefined"
            :aria-describedby="errorOf(question) ? errorId(question) : undefined"
            :color="errorOf(question) ? 'error' : undefined"
            :model-value="numberOf(question.code)"
            @update:model-value="value => setNumber(question.code, value)"
          />

          <template v-else>
            <UTextarea
              data-test="sim-text"
              class="mt-3 w-full"
              :rows="2"
              autoresize
              :aria-label="t('tests.questions.simulator.text', { code: question.code })"
              :aria-invalid="errorOf(question) ? 'true' : undefined"
              :aria-describedby="errorOf(question) ? errorId(question) : undefined"
              :color="errorOf(question) ? 'error' : undefined"
              :model-value="textOf(question.code)"
              @update:model-value="value => setText(question.code, String(value))"
            />
            <p class="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {{ t('tests.questions.simulator.freeText') }} · {{ t('tests.questions.simulator.chars', { count: textOf(question.code).trim().length, max: maxLengthOf(question) }) }}
            </p>
          </template>

          <p
            v-if="errorOf(question)"
            :id="errorId(question)"
            data-test="sim-error"
            role="alert"
            class="mt-1 text-xs text-error-600 dark:text-error-400"
          >
            {{ errorOf(question) }}
          </p>
        </li>
      </ul>

      <p
        v-if="!group.questions.length"
        class="mt-2 text-xs text-neutral-500 dark:text-neutral-400"
      >
        {{ t('tests.questions.simulator.empty') }}
      </p>
    </section>

    <p
      v-if="!visibleIds.size"
      class="text-sm text-neutral-600 dark:text-neutral-300"
    >
      {{ t('tests.questions.simulator.none') }}
    </p>
  </div>
</template>
