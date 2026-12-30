<script setup lang="ts">
import { TEST_1_CODE } from '#shared/utils/test1'

/**
 * HU011 / HU002: starts (or resumes) the assessment of the patient. Without the consent in
 * force it shows the consent first; once accepted the assessment starts and the form opens.
 */
const { t } = useI18n()
const localePath = useLocalePath()
const toast = useToast()
const consent = useConsent()

const { data: tests, status } = useFetch<Array<{ id: string, code: string }>>('/api/tests', { key: 'start-tests', default: () => [] })

/** The Test 1 when it is published; otherwise the first published test. */
const test = computed(() => tests.value.find(item => item.code === TEST_1_CODE) ?? tests.value[0] ?? null)
const loading = computed(() => status.value === 'pending' || consent.pending.value)
const starting = ref(false)
const gateOpen = ref(false)

interface ServerError { data?: { data?: { code?: string } } }

async function start() {
  if (!test.value) return
  starting.value = true
  try {
    const { id } = await $fetch<{ id: string }>('/api/assessments', { method: 'POST', body: { testId: test.value.id } })
    await navigateTo(localePath(`/dashboard/evaluacion/${id}`))
  }
  catch (error) {
    const code = (error as ServerError).data?.data?.code
    if (code === 'consent_required') {
      gateOpen.value = true
      return
    }
    toast.add({ title: t(`assessment.form.start.errors.${code === 'test_unavailable' ? code : 'unknown'}`), color: 'error', icon: 'i-lucide-circle-alert' })
  }
  finally {
    starting.value = false
  }
}

/** CA-01 (HU002): the consent comes before the assessment. */
function onStart() {
  if (!consent.isValid.value) {
    gateOpen.value = true
    return
  }
  start()
}

function onAccepted() {
  start()
}

function onRejected() {
  gateOpen.value = false
}
</script>

<template>
  <div>
    <UButton
      data-test="start"
      :label="starting ? t('assessment.form.start.starting') : t('assessment.form.start.start')"
      color="primary"
      size="lg"
      class="mt-6 min-h-11 rounded-full"
      icon="i-lucide-play"
      :loading="starting"
      :disabled="loading || !test"
      @click="onStart"
    />
    <p class="mt-2 text-xs text-neutral-400">
      {{ !loading && !test ? t('assessment.form.start.none') : t('assessment.form.start.body') }}
    </p>

    <AssessmentConsentGate
      v-model:open="gateOpen"
      @accepted="onAccepted"
      @rejected="onRejected"
    />
  </div>
</template>
