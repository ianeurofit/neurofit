<script setup lang="ts">
// HU015 CA-04: changing the topic and going to the form are always at hand.
defineProps<{ disabled?: boolean }>()
const emit = defineEmits<{ 'change-topic': [], 'switch-to-form': [] }>()

const { t } = useI18n()
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <UButton
      data-test="change-topic"
      color="neutral"
      variant="outline"
      icon="i-lucide-shuffle"
      class="min-h-11"
      :disabled="disabled"
      :label="t('assessment.chat.changeTopic')"
      @click="emit('change-topic')"
    />
    <UButton
      data-test="switch-to-form"
      color="neutral"
      variant="ghost"
      icon="i-lucide-list-checks"
      class="min-h-11"
      :label="t('assessment.chat.toForm')"
      @click="emit('switch-to-form')"
    />
  </div>
</template>
