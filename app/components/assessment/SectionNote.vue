<script setup lang="ts">
import { SECTION_NOTE_MAX } from '#shared/utils/access'
import type { NoteStatus } from '~/composables/useSectionNotes'

/** HU012 CA-05: the optional clinical observation of the evaluator for one section. */
const props = defineProps<{
  sectionId: string
  status: NoteStatus
  error: string | null
}>()

const note = defineModel<string>({ required: true })

const emit = defineEmits<{ save: [] }>()

const { t } = useI18n()

const inputId = computed(() => `section-note-${props.sectionId}`)
const tooLong = computed(() => note.value.trim().length > SECTION_NOTE_MAX)

function onSave() {
  emit('save')
}
</script>

<template>
  <section
    data-test="section-note"
    :aria-labelledby="`${inputId}-title`"
    class="space-y-3 rounded-2xl border border-dashed border-brand-300 bg-brand-50/40 p-4 sm:p-5 dark:border-brand-500/40 dark:bg-brand-900/10"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3
        :id="`${inputId}-title`"
        class="font-semibold"
      >
        {{ t('assessment.evaluator.note.title') }}
      </h3>
      <UBadge
        color="neutral"
        variant="subtle"
        icon="i-lucide-eye-off"
        class="rounded-full"
        :label="t('assessment.evaluator.note.private')"
      />
    </div>
    <p class="text-sm text-neutral-600 dark:text-neutral-300">
      {{ t('assessment.evaluator.note.help') }}
    </p>

    <UTextarea
      :id="inputId"
      v-model="note"
      data-test="section-note-input"
      :rows="3"
      autoresize
      class="w-full"
      :aria-label="t('assessment.evaluator.note.title')"
      :placeholder="t('assessment.evaluator.note.placeholder')"
      :aria-invalid="tooLong || Boolean(error)"
    />

    <div class="flex flex-wrap items-center justify-between gap-3">
      <p
        data-test="section-note-status"
        class="text-xs"
        :class="error || tooLong ? 'text-error-700 dark:text-error-400' : 'text-neutral-600 dark:text-neutral-300'"
        aria-live="polite"
      >
        <template v-if="tooLong">
          {{ t('assessment.evaluator.note.errors.note_too_long', { max: SECTION_NOTE_MAX }) }}
        </template>
        <template v-else-if="error">
          {{ t(`assessment.evaluator.note.errors.${['note_too_long', 'patient_not_assigned'].includes(error) ? error : 'unknown'}`, { max: SECTION_NOTE_MAX }) }}
        </template>
        <template v-else-if="status === 'saved'">
          {{ t('assessment.evaluator.note.saved') }}
        </template>
        <template v-else>
          {{ t('assessment.evaluator.note.chars', { count: note.trim().length, max: SECTION_NOTE_MAX }) }}
        </template>
      </p>
      <UButton
        data-test="section-note-save"
        size="sm"
        color="primary"
        variant="soft"
        icon="i-lucide-save"
        class="min-h-11"
        :loading="status === 'saving'"
        :disabled="tooLong"
        :label="t('assessment.evaluator.note.save')"
        @click="onSave"
      />
    </div>
  </section>
</template>
