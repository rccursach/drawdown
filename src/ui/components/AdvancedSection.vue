<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore } from '../stores/preferences'

/** Collapsed unless the setting says otherwise. The summary hints at what is inside. */
defineProps<{ summary?: string }>()
const { t } = useI18n()
const open = ref(usePreferencesStore().preferences.alwaysShowAdvanced)
defineExpose({ show: () => (open.value = true) })
</script>

<template>
  <details :open="open" @toggle="open = ($event.target as HTMLDetailsElement).open">
    <summary>
      {{ t('brews.advanced') }}
      <span v-if="summary" class="muted">· {{ summary }}</span>
    </summary>
    <div class="stack"><slot /></div>
  </details>
</template>

<style scoped>
details {
  border-top: 1px solid var(--line);
}
summary {
  padding: 0.75rem 0;
  font-weight: 600;
  cursor: pointer;
}
</style>
