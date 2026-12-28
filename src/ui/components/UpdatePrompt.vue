<script setup lang="ts">
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

/** An installed app can stay open for days, so look for updates whenever it comes back into view. */
const { needRefresh, updateServiceWorker } = useRegisterSW({
  onRegisteredSW: (_url, registration) => {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && navigator.onLine) registration?.update().catch(() => {})
    })
  },
  onRegisterError: (error) => console.error(error),
})
</script>

<template>
  <div role="status">
    <div v-if="needRefresh" class="prompt">
      <p>{{ t('update.text') }}</p>
      <div class="actions">
        <button type="button" @click="needRefresh = false">{{ t('update.later') }}</button>
        <button type="button" class="primary" @click="updateServiceWorker()">{{ t('update.reload') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Lets the prompt stick to the page and not to this wrapper. */
div[role='status'] {
  display: contents;
}
.prompt {
  position: sticky;
  z-index: 2;
  top: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  max-width: 60rem;
  margin: 0 auto;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--accent);
  background: var(--selected);
}
/* Out of the way while typing. See keyboard.ts. */
:root[data-typing] .prompt {
  position: static;
}
p {
  margin: 0;
}
</style>
