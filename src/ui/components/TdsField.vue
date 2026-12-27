<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Tds } from '@/domain/entities'
import { estimatedBeverageGrams, extractionYield } from '@/domain/extraction'
import { DEFAULT_TDS_PERCENT } from '@/domain/limits'
import { formatNumber } from '../format'
import { usePreferencesStore } from '../stores/preferences'
import NumberField from './NumberField.vue'

const props = defineProps<{ coffeeGrams: number; waterGrams: number }>()
const model = defineModel<Tds | null>({ required: true })
const { t } = useI18n()
const preferences = usePreferencesStore()

const measured = computed({
  get: () => model.value !== null,
  set: (on) => (model.value = on ? { percent: DEFAULT_TDS_PERCENT, beverageGrams: null } : null),
})
const show = (value: number | null, unit: string) =>
  value !== null && Number.isFinite(value) ? `${formatNumber(value, preferences.preferences.language)}${unit}` : '–'
</script>

<template>
  <div class="stack">
    <label class="check">
      <input v-model="measured" type="checkbox" />
      <span>{{ t('tds.measured') }}</span>
    </label>
    <template v-if="model">
      <div class="columns">
        <NumberField v-model="model.percent" :label="t('tds.tds')" unit="%" />
        <div class="field">
          <span id="yield-label" class="label">{{ t('tds.yield') }}</span>
          <output class="yield" aria-labelledby="yield-label">{{ show(extractionYield(props, model), '%') }}</output>
        </div>
      </div>
      <div>
        <NumberField v-model="model.beverageGrams" :label="t('tds.beverage')" unit="g" optional />
        <p v-if="model.beverageGrams === null" class="muted">
          {{ t('tds.estimated', { weight: show(estimatedBeverageGrams(coffeeGrams, waterGrams), ' g') }) }}
        </p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.yield {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--accent);
  font-size: 1.25rem;
  font-weight: 700;
}
</style>
