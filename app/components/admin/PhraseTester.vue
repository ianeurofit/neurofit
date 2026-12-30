<script setup lang="ts">
import { interpret } from '#shared/utils/nlMapping'
import type { MappableQuestion } from '#shared/utils/nlMapping'
import type { LocalizedText } from '#shared/types/assessment'
import { localize } from '#shared/utils/i18n'

// HU017: what a phrase would be understood as. It runs in the browser: nothing is saved and no
// model is called.
type TesterQuestion = MappableQuestion & { id: string, test: string, version: number, draft: boolean, code: string, prompt: LocalizedText }

const { t, locale } = useI18n()
const lang = computed(() => (locale.value === 'en' ? 'en' : 'es'))
const { data, status, error } = useFetch<{ questions: TesterQuestion[] }>('/api/admin/nl-mapping/questions', { lazy: true, server: false })

const selected = ref<string>()
const phrase = ref('')
const questions = computed(() => data.value?.questions ?? [])
// The same code may be in several tests or versions: then they are named too.
const testName = (question: TesterQuestion) => `${question.test} v${question.version}${question.draft ? ` (${t('ai.tester.draft')})` : ''}`
const severalTests = computed(() => new Set(questions.value.map(testName)).size > 1)
const items = computed(() => questions.value.map(question => ({
  value: question.id,
  label: `${severalTests.value ? `${testName(question)} · ` : ''}${question.code} · ${localize(question.prompt, lang.value)}`,
})))
const question = computed(() => questions.value.find(item => item.id === selected.value) ?? questions.value[0])

const understood = computed(() => {
  if (!question.value || !phrase.value.trim()) return ''
  const reading = interpret(question.value, phrase.value, lang.value)
  if (reading.kind !== 'value') return t(`ai.tester.${reading.kind}`)

  const label = (value: unknown) => {
    if (typeof value === 'boolean') return t(value ? 'ai.tester.yes' : 'ai.tester.no')
    const option = question.value!.options.find(item => item.value === value)
    return option ? localize(option.label, lang.value) : String(value).replace('.', lang.value === 'es' ? ',' : '.')
  }
  const values = Array.isArray(reading.value) ? reading.value : [reading.value]
  return values.map(label).join(', ') + (reading.other ? ` (${reading.other})` : '')
})

watch(question, value => (selected.value = value?.id), { immediate: true })
</script>

<template>
  <section
    aria-labelledby="phrase-tester-title"
    class="space-y-4"
  >
    <div>
      <h2
        id="phrase-tester-title"
        class="font-bold"
      >
        {{ t('ai.tester.title') }}
      </h2>
      <p class="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
        {{ t('ai.tester.intro') }}
      </p>
    </div>

    <USkeleton
      v-if="status === 'pending' || status === 'idle'"
      class="h-10 w-full"
    />
    <p
      v-else-if="error"
      class="text-sm text-error"
    >
      {{ t('ai.tester.loadError') }}
    </p>
    <p
      v-else-if="!questions.length"
      class="text-sm text-neutral-500"
    >
      {{ t('ai.tester.empty') }}
    </p>
    <template v-else>
      <UFormField :label="t('ai.tester.question')">
        <USelectMenu
          v-model="selected"
          :items="items"
          value-key="value"
          class="w-full"
        />
      </UFormField>
      <UFormField :label="t('ai.tester.phrase')">
        <UInput
          v-model="phrase"
          data-test="phrase"
          class="w-full"
        />
      </UFormField>
      <p
        v-if="understood"
        aria-live="polite"
        data-test="understood"
        class="text-sm"
      >
        <span class="font-semibold">{{ t('ai.tester.understood') }}:</span> {{ understood }}
      </p>
    </template>
  </section>
</template>
