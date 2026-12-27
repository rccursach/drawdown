<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Brew, Id, Pour } from '@/domain/entities'
import { addedGrams, formatRatio } from '@/domain/recipe'
import { formatDose, formatDuration, formatNumber } from '../format'
import { usePreferencesStore } from '../stores/preferences'
import AdvancedFacts from './AdvancedFacts.vue'

/** Everything about a brew except its date and score. Read-only. */
const props = defineProps<{
  brew: Pick<Brew, 'recipe' | 'notes' | 'tds' | 'cva'>
  nameOf: (id: Id | null) => string | null
}>()
const { t } = useI18n()
const preferences = usePreferencesStore()

const language = computed(() => preferences.preferences.language)
const grams = (value: number) => `${formatNumber(value, language.value)} g`

const facts = computed(() => {
  const { recipe } = props.brew
  const { grind, temperature } = recipe
  const accessories = recipe.accessoryIds.map(props.nameOf).filter(Boolean).join(', ')
  const setting = grind.setting && `${grind.setting} ${t(`recipe.${grind.unit}`)}`
  return [
    { label: t('brews.method'), value: props.nameOf(recipe.methodId) },
    { label: t('brews.filter'), value: props.nameOf(recipe.filterId) },
    ...(accessories ? [{ label: t('brews.accessories'), value: accessories }] : []),
    { label: t('recipe.grinder'), value: [props.nameOf(grind.grinderId), setting].filter(Boolean).join(', ') },
    { label: t('recipe.temperature'), value: `${temperature.celsius} °C` },
    { label: t('brews.dose'), value: formatDose(recipe.coffeeGrams, recipe.waterGrams, language.value) },
    { label: t('brews.ratio'), value: formatRatio(recipe.coffeeGrams, recipe.waterGrams) },
    { label: t('brews.totalTime'), value: formatDuration(recipe.totalSeconds) },
  ]
})
const added = computed(() => addedGrams(props.brew.recipe.pours))
const technique = ({ technique }: Pour) =>
  technique.mode === 'simple'
    ? t(`pours.${technique.type}`)
    : [technique.gramsPerSecond && `${formatNumber(technique.gramsPerSecond, language.value)} g/s`, technique.note]
        .filter(Boolean)
        .join(', ') || t('common.none')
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
          <span class="how">
            {{ technique(pour) }} · {{ t('pours.turbulence') }}: {{ t(`pours.${pour.turbulence}`).toLowerCase() }}
          </span>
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
