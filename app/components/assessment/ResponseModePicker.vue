<script setup lang="ts">
// HU046 CA-01: speak, write or fill in the form; the choice is remembered on the device.
export type ResponseMode = 'voice' | 'text' | 'form'

const KEY = 'neurofit.responseMode'
const mode = defineModel<ResponseMode>({ required: true })
const { t } = useI18n()

const options = [
  { value: 'voice', icon: 'i-lucide-mic' },
  { value: 'text', icon: 'i-lucide-keyboard' },
  { value: 'form', icon: 'i-lucide-list-checks' },
] as const

function choose(value: ResponseMode) {
  localStorage.setItem(KEY, value)
  mode.value = value
}

// The form is never opened on its own: only speaking or writing are restored.
onMounted(() => {
  const saved = localStorage.getItem(KEY)
  if ((saved === 'voice' || saved === 'text') && saved !== mode.value) mode.value = saved
})
</script>

<template>
  <div
    role="group"
    :aria-label="t('assessment.mode.label')"
    class="grid grid-cols-3 gap-2"
  >
    <UButton
      v-for="option in options"
      :key="option.value"
      :data-test="`mode-${option.value}`"
      :color="mode === option.value ? 'primary' : 'neutral'"
      :variant="mode === option.value ? 'solid' : 'outline'"
      :icon="option.icon"
      :aria-pressed="mode === option.value"
      class="min-h-14 min-w-0 flex-col justify-center gap-1 px-1 text-xs sm:flex-row sm:text-sm"
      :label="t(`assessment.mode.${option.value}`)"
      @click="choose(option.value)"
    />
  </div>
</template>
