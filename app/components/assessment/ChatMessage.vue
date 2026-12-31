<script setup lang="ts">
// HU015: one message, with who said it for screen readers.
defineProps<{ role: 'user' | 'assistant', content: string }>()

const { t } = useI18n()
</script>

<template>
  <li
    data-test="chat-message"
    class="flex"
    :class="role === 'user' ? 'justify-end' : 'justify-start'"
  >
    <p
      class="max-w-[85%] rounded-2xl px-4 py-2 text-sm break-words whitespace-pre-line"
      :class="role === 'user'
        ? 'rounded-br-sm bg-brand-700 text-white dark:bg-brand-600'
        : 'rounded-bl-sm bg-neutral-100 text-neutral-900 dark:bg-white/10 dark:text-neutral-100'"
    >
      <span class="sr-only">{{ t(`assessment.chat.said.${role}`) }} </span>{{ content }}
    </p>
  </li>
</template>
