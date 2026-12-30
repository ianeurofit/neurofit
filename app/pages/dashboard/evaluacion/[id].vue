<script setup lang="ts">
import { ROLE_HOME } from '#shared/utils/roles'

/** HU011: the patient answers their assessment. */
definePageMeta({ layout: 'dashboard', titleKey: 'dashboard.titles.evaluation' })

const { t } = useI18n()
const route = useRoute()

useSeoMeta({ title: () => t('assessment.form.title'), robots: 'noindex' })
</script>

<template>
  <AssessmentForm
    class="mx-auto max-w-3xl"
    :assessment-id="String(route.params.id)"
    :back-to="ROLE_HOME.user"
  />
</template>
