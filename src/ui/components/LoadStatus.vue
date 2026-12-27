<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { LoadFailure } from '../useLoad'
import BackLink from './BackLink.vue'

defineProps<{ failure: LoadFailure | undefined }>()
const { t } = useI18n()
</script>

<template>
  <div v-if="failure">
    <BackLink v-if="failure !== 'loadFailed'" />
    <p role="alert">{{ t(`common.${failure}`) }}</p>
  </div>
  <p v-else class="muted">{{ t('common.loading') }}</p>
</template>
