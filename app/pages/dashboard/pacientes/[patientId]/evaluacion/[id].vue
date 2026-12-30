<script setup lang="ts">
/**
 * HU012: the evaluator fills the assessment of an assigned patient during the consultation,
 * with the same form as the patient (RF-01), the source of each answer (CA-04) and a clinical
 * note per section, never visible to the patient (CA-05).
 */
definePageMeta({ layout: 'dashboard', titleKey: 'dashboard.titles.evaluation' })

const { t } = useI18n()
const route = useRoute()

useSeoMeta({ title: () => t('assessment.evaluator.title'), robots: 'noindex' })

const assessmentId = String(route.params.id)
const patientId = String(route.params.patientId)

const sectionNotes = useSectionNotes(assessmentId)
const { status: noteStatus, errors: noteErrors } = sectionNotes
</script>

<template>
  <AssessmentForm
    class="mx-auto max-w-3xl"
    :assessment-id="assessmentId"
    :patient-id="patientId"
    back-to="/dashboard/pacientes"
  >
    <template #section-after="{ section }">
      <AssessmentSectionNote
        :key="section.id"
        :model-value="sectionNotes.noteOf(section.id)"
        :section-id="section.id"
        :status="noteStatus[section.id] ?? 'idle'"
        :error="noteErrors[section.id] ?? null"
        @update:model-value="value => sectionNotes.setNote(section.id, value)"
        @save="sectionNotes.save(section.id)"
      />
    </template>
  </AssessmentForm>
</template>
