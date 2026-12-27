<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, RouterView } from 'vue-router'
import DripperIcon from './components/DripperIcon.vue'
import UpLink from './components/UpLink.vue'
import UpdatePrompt from './components/UpdatePrompt.vue'
import { useCatalogStore } from './stores/catalog'

const { t } = useI18n()
const catalog = useCatalogStore()
const status = ref<'loading' | 'ready' | 'failed'>('loading')

catalog.load().then(
  () => (status.value = 'ready'),
  (error) => {
    console.error(error)
    status.value = 'failed'
  },
)
</script>

<template>
  <header class="bar">
    <UpLink to="/" class="brand" :aria-label="t('nav.home')">
      <DripperIcon class="logo" />
      <span class="name"><span>Brewers Party :</span> <span>Drawdown</span></span>
    </UpLink>
    <RouterLink to="/settings">{{ t('nav.settings') }}</RouterLink>
  </header>
  <UpdatePrompt />
  <main>
    <p v-if="status === 'failed'" role="alert">{{ t('common.loadFailed') }}</p>
    <!-- Keyed by address, so that moving between two items starts a fresh page. -->
    <RouterView v-else-if="status === 'ready'" v-slot="{ Component, route }">
      <component :is="Component" :key="route.fullPath" />
    </RouterView>
  </main>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  max-width: 60rem;
  margin: 0 auto;
  padding: 0.75rem 1rem;
}
.bar a {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--muted);
  text-decoration: none;
}
.bar .brand {
  gap: 0.75rem;
  color: var(--text);
}
.logo {
  flex-shrink: 0;
  width: 2.25rem;
}
/* Breaks after the colon when it does not fit on one line. */
.name {
  font: 900 1.3rem/1.1 var(--dots);
  font-variation-settings: 'ROND' 100;
}
.name span {
  display: inline-block;
}
main {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0 1rem 3rem;
}
</style>
