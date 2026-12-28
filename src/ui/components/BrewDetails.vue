<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Brew } from '@/domain/entities'
import { addedGrams } from '@/domain/recipe'
import { pourTechnique, recipeFacts, type NameOf } from '../brewFacts'
import { formatDuration, formatNumber } from '../format'
import { usePreferencesStore } from '../stores/preferences'
import AdvancedFacts from './AdvancedFacts.vue'

/** Everything about a brew except its date and score. Read-only. */
const props = defineProps<{
  brew: Pick<Brew, 'recipe' | 'notes' | 'tds' | 'cva'>
  nameOf: NameOf
}>()
const { t } = useI18n()
const preferences = usePreferencesStore()

const language = computed(() => preferences.preferences.language)
const grams = (value: number) => `${formatNumber(value, language.value)} g`

const facts = computed(() => recipeFacts(props.brew.recipe, props.nameOf))
const added = computed(() => addedGrams(props.brew.recipe.pours))
</script>

<template>
  <div class="stack">
    <p v-if="brew.notes" class="notes">{{ brew.notes }}</p>

    <dl class="facts">
      <div v-for="fact in facts" :key="fact.label">
        <dt>{{ fact.label }}</dt>
        <dd>{{ fact.value || t('common.none') }}</dd>
      </div>
    </dl>

    <section>
      <h2>{{ t('pours.title') }}</h2>
      <ol class="pours">
        <li v-for="(pour, index) in brew.recipe.pours" :key="index">
          <span class="time readout">{{ formatDuration(pour.startSeconds) }}</span>
          <strong>{{ grams(pour.targetGrams) }}</strong>
          <span class="muted">{{ t('pours.adds', { grams: formatNumber(added[index] ?? 0, language) }) }}</span>
          <span class="how">{{ pourTechnique(pour) }}</span>
        </li>
      </ol>
    </section>

    <section v-if="brew.recipe.instructions">
      <h2>{{ t('recipe.instructions') }}</h2>
      <p class="notes instructions">{{ brew.recipe.instructions }}</p>
    </section>

    <AdvancedFacts :brew="brew" />
  </div>
</template>

<style scoped>
.notes {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.instructions {
  margin-top: 0.5rem;
}
.pours {
  margin: 0;
  padding: 0;
  list-style: none;
}
.pours li {
  display: grid;
  grid-template-columns: 4rem auto 1fr;
  gap: 0.1rem 0.75rem;
  align-items: baseline;
  padding: 0.7rem 0;
  border-top: 1px solid var(--line);
}
.time {
  font-size: 1.25rem;
}
.how {
  grid-column: 2 / -1;
  overflow-wrap: anywhere;
}
</style>
