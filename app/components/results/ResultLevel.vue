<script setup lang="ts">
import type { AlertLevel } from '#shared/types/assessment'

/** HU020 CA-02: the traffic light always has an icon and a text besides the color. */
defineProps<{ level: AlertLevel }>()

const { t } = useI18n()

const STYLE: Record<AlertLevel, { color: 'success' | 'warning' | 'error', icon: string }> = {
  green: { color: 'success', icon: 'i-lucide-circle-check' },
  yellow: { color: 'warning', icon: 'i-lucide-triangle-alert' },
  orange: { color: 'warning', icon: 'i-lucide-octagon-alert' },
  red: { color: 'error', icon: 'i-lucide-siren' },
}
</script>

<template>
  <UBadge
    :color="STYLE[level].color"
    variant="subtle"
    class="gap-1 rounded-full"
    :data-level="level"
  >
    <UIcon
      data-test="level-icon"
      :name="STYLE[level].icon"
      class="size-4 shrink-0"
      aria-hidden="true"
    />
    {{ t(`results.levels.${level}`) }}
  </UBadge>
</template>
