<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Score } from '@/domain/entities'
import { FACES, SCORES } from './scores'

const model = defineModel<Score | null>({ required: true })
const { t } = useI18n()
</script>

<template>
  <fieldset class="field">
    <legend class="label">
      {{ t('brews.score') }}
      <template v-if="model">· {{ t('score.of', { n: model }) }} {{ t(`score.${model}`) }}</template>
    </legend>
    <div class="faces">
      <!-- Pressing the chosen face again clears the score. -->
      <button
        v-for="score in SCORES"
        :key="score"
        type="button"
        :aria-pressed="model === score"
        :aria-label="`${t('score.of', { n: score })}, ${t(`score.${score}`)}`"
        @click="model = model === score ? null : score"
      >
        {{ FACES[score] }}
      </button>
    </div>
  </fieldset>
</template>

<style scoped>
.faces {
  display: flex;
  gap: 0.5rem;
}
button {
  flex: 1;
  padding: 0.4rem 0;
  font-size: 1.75rem;
  line-height: 1.3;
}
/* The chosen face lights up. */
.faces:has([aria-pressed='true']) button[aria-pressed='false'] {
  filter: grayscale(1);
}
button[aria-pressed='true'] {
  border-color: var(--accent);
  background: var(--selected);
  box-shadow: 0 0 0 1px var(--accent);
}
</style>
