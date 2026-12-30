<script setup lang="ts">
import { TEST_1_CODE } from '#shared/utils/test1'

/**
 * HU012 CA-01 / CA-06: the evaluator starts (or resumes) the assessment of an assigned patient
 * and opens the form. The patient must have accepted the consent in force (HU002).
 */
const props = defineProps<{ patientId: string, patientName: string }>()

const { t } = useI18n()
const localePath = useLocalePath()
const starting = ref(false)
/** Why it could not start, shown next to the button. */
const error = ref<string | null>(null)

interface ServerError { data?: { data?: { code?: string } } }

const KNOWN = ['consent_required', 'test_unavailable', 'patient_not_assigned']

async function onEvaluate() {
  starting.value = true
  error.value = null
  try {
    const tests = await $fetch<Array<{ id: string, code: string }>>('/api/tests')
    // The Test 1 when it is published; otherwise the first published test.
    const test = tests.find(item => item.code === TEST_1_CODE) ?? tests[0]
    if (!test) {
      error.value = 'test_unavailable'
      return
    }
    const { id } = await $fetch<{ id: string }>('/api/assessments', { method: 'POST', body: { testId: test.id, patientId: props.patientId } })
    await navigateTo(localePath(`/dashboard/pacientes/${props.patientId}/evaluacion/${id}`))
  }
  catch (failure) {
    const code = (failure as ServerError).data?.data?.code ?? ''
    error.value = KNOWN.includes(code) ? code : 'unknown'
  }
  finally {
    starting.value = false
  }
}
</script>

<template>
  <div class="flex w-full flex-col items-stretch gap-1 sm:w-auto sm:items-end">
    <UButton
      data-test="evaluate"
      size="sm"
      color="primary"
      variant="soft"
      icon="i-lucide-clipboard-pen-line"
      class="min-h-11 shrink-0 rounded-full"
      :loading="starting"
      :label="t('assessment.evaluator.start.label')"
      :aria-label="t('assessment.evaluator.start.aria', { name: patientName })"
      @click="onEvaluate"
    />
    <p
      v-if="error"
      data-test="evaluate-error"
      role="alert"
      class="max-w-xs text-xs text-warning-700 sm:text-end dark:text-warning-300"
    >
      {{ t(`assessment.evaluator.start.errors.${error}`) }}
    </p>
  </div>
</template>
