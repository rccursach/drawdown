<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, RouterView } from 'vue-router'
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
    <UpLink to="/" class="brand" :aria-label="t('nav.home')">Drawdown</UpLink>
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
  color: var(--accent);
  font-size: 1.15rem;
  font-weight: 700;
}
main {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0 1rem 3rem;
}
</style>
