<script setup lang="ts">
import type { Answer, AnswerValue, Locale } from '#shared/types/assessment'
import type { AssessmentStep } from '~/composables/useAssessment'

/** HU011 CA-01: one section on screen, with its visible questions (they appear and go with motion). */
defineProps<{
  step: AssessmentStep
  answers: Record<string, Answer>
  errors: Record<string, string>
  pending: string[]
  disabled?: boolean
  /** HU012 CA-04: the evaluator sees who gave each answer. */
  showSource?: boolean
}>()

const emit = defineEmits<{ answer: [code: string, value: AnswerValue | null], decline: [code: string] }>()

const { t, locale } = useI18n()

function onAnswer(code: string, value: AnswerValue | null) {
  emit('answer', code, value)
}

function onDecline(code: string) {
  emit('decline', code)
}
</script>

<template>
  <section
    :aria-labelledby="`section-${step.section.id}`"
    class="space-y-4"
  >
    <h2
      :id="`section-${step.section.id}`"
      data-test="section-title"
      tabindex="-1"
      class="text-xl font-bold break-words focus:outline-none sm:text-2xl"
    >
      {{ localize(step.section.title, locale as Locale) }}
    </h2>

    <ul
      v-if="step.questions.length"
      v-auto-animate
      class="space-y-4"
    >
      <li
        v-for="question in step.questions"
        :key="question.id"
      >
        <AssessmentQuestionField
          :question="question"
          :value="answers[question.code]?.value ?? null"
          :state="answers[question.code]?.state ?? null"
          :error="errors[question.code] ?? null"
          :disabled="disabled"
          :highlighted="pending.includes(question.code)"
          :source="showSource ? answers[question.code]?.source ?? null : null"
          @answer="value => onAnswer(question.code, value)"
          @decline="onDecline(question.code)"
        />
      </li>
    </ul>
    <p
      v-else
      class="text-sm text-neutral-600 dark:text-neutral-300"
    >
      {{ t('assessment.form.empty') }}
    </p>

    <!-- HU012 CA-05: the clinical note of the evaluator for this section. -->
    <slot name="after" />
  </section>
</template>
