<script setup lang="ts">
/** HU045: the superuser chooses the AI provider of the assistant, tests it and turns it on. */
import { validateAiSettings } from '#shared/utils/aiSettings'
import type { AiProvider, AiSettings } from '#shared/utils/aiSettings'

definePageMeta({ layout: 'dashboard', titleKey: 'dashboard.titles.aiSettings' })

interface View { settings: AiSettings | null, hasKey: boolean, providers: Array<AiProvider & { hasKey: boolean, keyHint?: string | null }> }

const { t } = useI18n()
const toast = useToast()

useSeoMeta({ title: () => t('ai.settings.title'), robots: 'noindex' })

const url = '/api/admin/ai-settings'
const { data, status, error, refresh } = useFetch<View>(url)

const form = reactive<AiSettings>({ provider: 'anthropic', model: 'claude-opus-5-6', region: 'global', retentionDays: 30, active: false })
watch(data, (view) => {
  if (view?.settings) Object.assign(form, view.settings)
}, { immediate: true })

const provider = computed(() => data.value?.providers.find(item => item.id === form.provider))
const providerItems = computed(() => (data.value?.providers ?? []).map(item => ({ value: item.id, label: item.name })))
const { data: models, refresh: refreshModels } = useFetch<Array<{ id: string, name: string }>>(`${url}/models`, { query: { provider: toRef(form, 'provider') } })
// A saved model that is no longer listed stays selectable.
const modelItems = computed(() => {
  const listed = models.value?.length ? models.value : provider.value?.models ?? []
  const items = listed.map(item => ({ value: item.id, label: item.name }))
  return items.some(item => item.value === form.model) ? items : [...items, { value: form.model, label: form.model }]
})
const regionItems = computed(() => (provider.value?.regions ?? []).map(value => ({ value, label: t(`ai.settings.regions.${value}`) })))

// The key is write-only: it is sent once and the browser never gets it back.
const apiKey = ref('')
const keyBusy = ref(false)
const keyError = ref('')
watch(() => form.provider, () => {
  apiKey.value = ''
  keyError.value = ''
})

async function changeKey(method: 'PUT' | 'DELETE') {
  keyBusy.value = true
  keyError.value = ''
  result.value = null
  try {
    await $fetch(`${url}/keys`, method === 'PUT'
      ? { method, body: { provider: form.provider, key: apiKey.value } }
      : { method, query: { provider: form.provider } })
    apiKey.value = ''
    toast.add({ title: t(method === 'PUT' ? 'ai.settings.key.saved' : 'ai.settings.key.removed'), color: 'success' })
    await Promise.all([refresh(), refreshModels()])
  }
  catch (failure) {
    const invalid = (failure as { data?: { statusMessage?: string } }).data?.statusMessage === 'invalid_key_format'
    keyError.value = t(invalid ? 'ai.settings.key.invalid' : 'ai.settings.saveError')
  }
  keyBusy.value = false
}

// Choosing another company starts from its own model and region.
function chooseProvider(id: unknown) {
  const chosen = data.value?.providers.find(item => item.id === id)
  if (!chosen) return
  form.model = chosen.defaultModel
  form.region = chosen.regions[0]!
}

const saving = ref(false)
const testing = ref(false)
const message = ref('')
const result = ref<{ ok: boolean, reason?: string } | null>(null)

// A test says something only about what was tested.
watch(() => [form.provider, form.model, form.region], () => {
  result.value = null
})

function reasonOf(failure: unknown): string {
  const code = (failure as { data?: { statusMessage?: string } }).data?.statusMessage
  return code === 'missing_key' || code === 'invalid_settings' ? t(`ai.settings.reasons.${code}`) : t('ai.settings.saveError')
}

async function send<T>(path: string, method: 'PUT' | 'POST'): Promise<T | null> {
  message.value = ''
  const check = validateAiSettings({ ...form })
  if (!check.ok) {
    message.value = check.errors.map(item => t(`ai.settings.errors.${item.code}`)).join(' ')
    return null
  }
  try {
    return await $fetch(path, { method, body: check.settings }) as T
  }
  catch (failure) {
    message.value = reasonOf(failure)
    return null
  }
}

async function save() {
  saving.value = true
  if (await send(url, 'PUT')) {
    toast.add({ title: t('ai.settings.saved'), color: 'success' })
    await refresh()
  }
  saving.value = false
}

async function test() {
  testing.value = true
  result.value = null
  result.value = await send(`${url}/test`, 'POST')
  testing.value = false
}
</script>

<template>
  <div class="max-w-2xl space-y-5">
    <div>
      <h2 class="text-xl font-bold">
        {{ t('ai.settings.title') }}
      </h2>
      <p class="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
        {{ t('ai.settings.intro') }}
      </p>
    </div>

    <p
      v-if="status === 'pending' && !data"
      role="status"
    >
      {{ t('ai.settings.loading') }}
    </p>
    <UAlert
      v-else-if="error"
      color="error"
      variant="subtle"
      :title="t('ai.settings.loadError')"
    />

    <div
      v-else
      class="space-y-4"
    >
      <UFormField :label="t('ai.settings.provider')">
        <USelect
          v-model="form.provider"
          :items="providerItems"
          class="w-full"
          @update:model-value="chooseProvider"
        />
      </UFormField>

      <UAlert
        v-if="provider && !provider.hasKey"
        data-test="missing-key"
        color="warning"
        variant="subtle"
        icon="i-lucide-key-round"
        :title="t('ai.settings.missingKey.title')"
        :description="t('ai.settings.missingKey.text')"
      />

      <form
        class="space-y-2"
        @submit.prevent="changeKey('PUT')"
      >
        <UFormField
          :label="t('ai.settings.key.label')"
          :help="provider?.keyHint ? t('ai.settings.key.stored', { hint: provider.keyHint }) : provider?.hasKey ? t('ai.settings.key.fromServer') : t('ai.settings.key.help')"
          :error="keyError || undefined"
        >
          <UInput
            v-model="apiKey"
            data-test="api-key"
            type="password"
            autocomplete="off"
            class="w-full"
          />
        </UFormField>
        <div class="flex flex-wrap gap-2">
          <UButton
            type="submit"
            icon="i-lucide-key-round"
            :loading="keyBusy"
            :disabled="!apiKey.trim()"
            :label="t('ai.settings.key.save')"
          />
          <UButton
            v-if="provider?.keyHint"
            color="error"
            variant="ghost"
            :disabled="keyBusy"
            :label="t('ai.settings.key.remove')"
            @click="changeKey('DELETE')"
          />
        </div>
      </form>

      <form
        class="space-y-4"
        @submit.prevent="save"
      >
        <UFormField
          :label="t('ai.settings.model')"
          :help="t('ai.settings.modelHelp')"
        >
          <USelectMenu
            v-model="form.model"
            :items="modelItems"
            value-key="value"
            :search-input="{ placeholder: t('ai.settings.modelSearch') }"
            class="w-full"
          />
        </UFormField>
        <UFormField :label="t('ai.settings.region')">
          <USelect
            v-model="form.region"
            :items="regionItems"
            class="w-full"
          />
        </UFormField>
        <UFormField
          :label="t('ai.settings.retention')"
          :help="t('ai.settings.retentionHelp')"
        >
          <UInput
            v-model.number="form.retentionDays"
            type="number"
            min="0"
            class="w-full"
          />
        </UFormField>
        <USwitch
          v-model="form.active"
          data-test="activate"
          :label="t('ai.settings.active')"
          :disabled="!provider?.hasKey && !form.active"
        />

        <p
          v-if="message"
          role="alert"
          class="text-sm text-error"
        >
          {{ message }}
        </p>
        <UAlert
          v-if="result"
          :color="result.ok ? 'success' : 'error'"
          variant="subtle"
          :title="result.ok ? t('ai.settings.testOk') : t(`ai.settings.reasons.${result.reason}`)"
        />

        <div class="flex flex-wrap gap-2">
          <UButton
            type="submit"
            :loading="saving"
            :label="t('ai.settings.save')"
          />
          <UButton
            variant="outline"
            icon="i-lucide-plug"
            :loading="testing"
            :disabled="!provider?.hasKey"
            :label="t('ai.settings.test')"
            @click="test"
          />
        </div>
      </form>

      <AdminPhraseTester />
    </div>
  </div>
</template>
