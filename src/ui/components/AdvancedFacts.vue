<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Brew } from '@/domain/entities'
import { estimatedBeverageGrams, extractionYield } from '@/domain/extraction'
import { CVA_INTENSITY } from '@/domain/limits'
import { formatNumber } from '../format'
import { usePreferencesStore } from '../stores/preferences'
import AdvancedSection from './AdvancedSection.vue'
import { CVA_ATTRIBUTES } from './cvaAttributes'

/** Read-only water, TDS and CVA. Shows nothing when a brew has none of them. */
const props = defineProps<{ brew: Pick<Brew, 'recipe' | 'tds' | 'cva'> }>()
const { t } = useI18n()
const preferences = usePreferencesStore()
const number = (value: number, digits = 1) => formatNumber(value, preferences.preferences.language, digits)

const water = computed(() => {
  const { water } = props.brew.recipe
  if (!water) return null
  const minerals = water.ppm === null ? '' : `${number(water.ppm)} ppm`
  return { notes: water.notes, text: [water.name, minerals].filter(Boolean).join(', ') }
})
const tds = computed(() => {
  const { recipe, tds } = props.brew
  if (!tds) return null
  const result = extractionYield(recipe, tds)
  const weight = tds.beverageGrams ?? estimatedBeverageGrams(recipe.coffeeGrams, recipe.waterGrams)
  return {
    percent: `${number(tds.percent, 2)}%`,
    yield: result === null ? t('common.none') : `${number(result)}%`,
    beverage: `${number(weight)} g${tds.beverageGrams === null ? ` (${t('tds.estimate')})` : ''}`,
  }
})
const attributes = computed(() => {
  const { cva } = props.brew
  if (!cva) return []
  const descriptors = {
    aroma: cva.aroma.descriptors.map((option) => t(`olfactory.${option}`)),
    flavor: [
      ...cva.flavor.descriptors.map((option) => t(`olfactory.${option}`)),
      ...cva.flavor.mainTastes.map((option) => t(`mainTastes.${option}`)),
    ],
    acidity: [],
    sweetness: [],
    mouthfeel: cva.mouthfeel.descriptors.map((option) => t(`mouthfeel.${option}`)),
  }
  return CVA_ATTRIBUTES.map((key) => ({ key, ...cva[key], descriptors: descriptors[key].join(', ') })).filter(
    ({ intensity, notes, descriptors }) => intensity !== null || notes || descriptors,
  )
})
const summary = computed(() =>
  [water.value?.text, tds.value && `${t('tds.yield')} ${tds.value.yield}`, attributes.value.length > 0 && 'CVA']
    .filter(Boolean)
    .join(', '),
)
</script>

<template>
  <AdvancedSection v-if="water || tds || attributes.length" :summary="summary">
    <dl v-if="water" class="facts">
      <div>
        <dt>{{ t('recipe.water') }}</dt>
        <dd>{{ water.text || t('common.none') }}</dd>
      </div>
      <div v-if="water.notes">
        <dt>{{ t('water.notes') }}</dt>
        <dd class="notes">{{ water.notes }}</dd>
      </div>
    </dl>
    <dl v-if="tds" class="facts">
      <div>
        <dt>{{ t('tds.tds') }}</dt>
        <dd>{{ tds.percent }}</dd>
      </div>
      <div>
        <dt>{{ t('tds.yield') }}</dt>
        <dd>{{ tds.yield }}</dd>
      </div>
      <div>
        <dt>{{ t('tds.beverage') }}</dt>
        <dd>{{ tds.beverage }}</dd>
      </div>
    </dl>
    <dl v-if="attributes.length" class="cva">
      <div v-for="attribute in attributes" :key="attribute.key">
        <dt>
          {{ t(`cva.${attribute.key}`) }}
          <span v-if="attribute.intensity !== null">{{ attribute.intensity }}/{{ CVA_INTENSITY.max }}</span>
        </dt>
        <dd v-if="attribute.descriptors" class="muted">{{ attribute.descriptors }}</dd>
        <dd v-if="attribute.notes" class="notes">{{ attribute.notes }}</dd>
      </div>
    </dl>
  </AdvancedSection>
</template>

<style scoped>
.cva {
  display: grid;
  gap: 0.8rem;
  margin: 0;
}
dt {
  font-weight: 600;
}
.facts dt {
  font-weight: 400;
}
dt span {
  color: var(--accent);
}
dd {
  margin: 0;
}
.notes {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
