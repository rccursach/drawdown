<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { LoadFailure } from '../useLoad'

defineProps<{ failure: LoadFailure | undefined }>()
const { t } = useI18n()
</script>

<template>
  <p v-if="failure" role="alert">{{ t(`common.${failure}`) }}</p>
  <p v-else class="muted">{{ t('common.loading') }}</p>
</template>
