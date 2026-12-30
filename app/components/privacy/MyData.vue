<script setup lang="ts">
/** HU025: download my data, or delete it together with the account. */
const { t } = useI18n()
const localePath = useLocalePath()
const client = useSupabaseClient()
const { profile } = useProfile()

const asking = ref(false)
const understood = ref(false)
const deleting = ref(false)
const failed = ref(false)

function cancel() {
  asking.value = false
  understood.value = false
  failed.value = false
}

async function remove() {
  deleting.value = true
  failed.value = false
  try {
    await $fetch('/api/me/delete-request', { method: 'POST', body: { confirm: true } })
    // The account no longer exists: only the local session is left to clear.
    await client.auth.signOut({ scope: 'local' }).catch(() => {})
    profile.value = null
    await navigateTo(`${localePath('/login')}?error=cuenta-eliminada`, { external: true })
  }
  catch {
    failed.value = true
    deleting.value = false
  }
}
</script>

<template>
  <section
    aria-labelledby="privacy-title"
    class="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-white/10 dark:bg-ink-900"
  >
    <h3
      id="privacy-title"
      class="font-bold"
    >
      {{ t('privacy.title') }}
    </h3>
    <p class="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
      {{ t('privacy.intro') }}
    </p>
    <div class="mt-4 flex flex-wrap gap-3">
      <UButton
        to="/api/me/export"
        external
        variant="outline"
        icon="i-lucide-download"
        :label="t('privacy.export')"
      />
      <UButton
        v-if="!asking"
        data-test="delete-open"
        color="error"
        variant="ghost"
        icon="i-lucide-trash-2"
        :label="t('privacy.delete.open')"
        @click="() => { asking = true }"
      />
    </div>

    <div
      v-if="asking"
      class="mt-4 space-y-3 rounded-xl border border-error/40 p-4 text-sm"
    >
      <p class="font-medium">
        {{ t('privacy.delete.warning') }}
      </p>
      <p>{{ t('privacy.delete.kept') }}</p>
      <UCheckbox
        v-model="understood"
        :label="t('privacy.delete.understood')"
      />
      <p
        v-if="failed"
        role="alert"
        class="text-error"
      >
        {{ t('privacy.delete.error') }}
      </p>
      <div class="flex flex-wrap gap-2">
        <UButton
          data-test="delete-confirm"
          color="error"
          :disabled="!understood"
          :loading="deleting"
          :label="t('privacy.delete.confirm')"
          @click="remove"
        />
        <UButton
          variant="ghost"
          :disabled="deleting"
          :label="t('privacy.delete.cancel')"
          @click="cancel"
        />
      </div>
    </div>
  </section>
</template>
