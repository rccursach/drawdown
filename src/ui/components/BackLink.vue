<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { RouteLocationRaw } from 'vue-router'
import UpLink from './UpLink.vue'

/** An installed app has no browser back button, so every page needs its own way out. Leads to the bean list by default. */
defineProps<{ to?: RouteLocationRaw; label?: string }>()
const { t } = useI18n()
</script>

<template>
  <UpLink :to="to ?? { name: 'beans' }" class="back">← {{ label ?? t('beans.title') }}</UpLink>
</template>

<style scoped>
.back {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  min-height: 2.75rem;
  overflow-wrap: anywhere;
}
</style>
