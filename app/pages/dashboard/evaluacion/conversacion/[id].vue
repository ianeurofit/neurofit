<script setup lang="ts">
/** HU015: the patient answers their assessment by talking. */
definePageMeta({ layout: 'dashboard', titleKey: 'dashboard.titles.evaluation' })

const { t } = useI18n()
const route = useRoute()

useSeoMeta({ title: () => t('assessment.chat.title'), robots: 'noindex' })
</script>

<template>
  <AssessmentChatPanel
    class="mx-auto max-w-2xl"
    :assessment-id="String(route.params.id)"
  />
</template>
