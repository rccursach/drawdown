<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Score } from '@/domain/entities'
import { FACES } from './scores'

defineProps<{ score: Score | null }>()
const { t } = useI18n()
</script>

<template>
  <span v-if="score" class="score">
    <span aria-hidden="true">{{ FACES[score] }}</span> {{ t('score.of', { n: score }) }}
  </span>
  <span v-else class="score"
    ><span aria-hidden="true">–</span><span class="visually-hidden">{{ t('score.unscored') }}</span></span
  >
</template>

<style scoped>
.score {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
