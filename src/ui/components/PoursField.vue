<script setup lang="ts">
import { computed, toRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Pour, PourTechnique, PourType, Turbulence } from '@/domain/entities'
import { addedGrams, nextPour, pourWarnings } from '@/domain/recipe'
import { formatNumber } from '../format'
import { usePreferencesStore } from '../stores/preferences'
import DurationField from './DurationField.vue'
import NumberField from './NumberField.vue'
import SegmentedField from './SegmentedField.vue'

const props = defineProps<{ waterGrams: number; totalSeconds: number }>()
const pours = defineModel<Pour[]>({ required: true })

const { t } = useI18n()
const preferences = usePreferencesStore()

const added = computed(() => addedGrams(pours.value))
const warnings = computed(() => pourWarnings({ ...props, pours: pours.value }))
const warningsFor = (index: number) =>
  warnings.value.filter((warning) => 'pourIndex' in warning && warning.pourIndex === index)
const totalWarning = computed(() => warnings.value.some(({ type }) => type === 'lastTargetDiffersFromWater'))
const grams = (value: number) => (Number.isFinite(value) ? formatNumber(value, preferences.preferences.language) : '–')

const turbulences = computed(() =>
  (['low', 'medium', 'high'] satisfies Turbulence[]).map((value) => ({ value, label: t(`pours.${value}`) })),
)
const types = computed(() =>
  (['circular', 'center', 'zigzag'] satisfies PourType[]).map((value) => ({ value, label: t(`pours.${value}`) })),
)

/** What each pour had in its other mode, so that switching back loses nothing before saving. */
const hidden = new WeakMap<Pour, PourTechnique>()
const toggleAdvanced = (pour: Pour) => {
  const key = toRaw(pour)
  const previous = hidden.get(key)
  hidden.set(key, { ...pour.technique })
  pour.technique =
    previous ??
    (pour.technique.mode === 'simple'
      ? { mode: 'advanced', gramsPerSecond: null, note: '' }
      : { mode: 'simple', type: 'circular' })
}

const add = () => pours.value.push(nextPour(pours.value))
const remove = (index: number) => pours.value.splice(index, 1)
const move = (index: number, step: 1 | -1) => {
  const [pour] = pours.value.splice(index, 1)
  if (pour) pours.value.splice(index + step, 0, pour)
}
</script>

<template>
  <div class="stack">
    <ol>
      <li v-for="(pour, index) in pours" :key="index" class="card stack">
        <header>
          <h3>{{ t('pours.pour', { n: index + 1 }) }}</h3>
          <span class="muted">{{ t('pours.adds', { grams: grams(added[index] ?? NaN) }) }}</span>
          <span class="tools">
            <button
              type="button"
              class="icon"
              :disabled="index === 0"
              :aria-label="t('pours.moveUp', { n: index + 1 })"
              @click="move(index, -1)"
            >
              ↑
            </button>
            <button
              type="button"
              class="icon"
              :disabled="index === pours.length - 1"
              :aria-label="t('pours.moveDown', { n: index + 1 })"
              @click="move(index, 1)"
            >
              ↓
            </button>
            <button
              type="button"
              class="icon"
              :disabled="pours.length === 1"
              :aria-label="t('pours.remove', { n: index + 1 })"
              @click="remove(index)"
            >
              ✕
            </button>
          </span>
        </header>
        <div class="columns">
          <NumberField v-model="pour.targetGrams" :label="t('pours.target')" unit="g" />
          <DurationField v-model="pour.startSeconds" :label="t('pours.start')" />
        </div>
        <div class="wide-columns">
          <SegmentedField v-model="pour.turbulence" :label="t('pours.turbulence')" :options="turbulences" />
          <SegmentedField
            v-if="pour.technique.mode === 'simple'"
            v-model="pour.technique.type"
            :label="t('pours.type')"
            :options="types"
          />
          <NumberField
            v-else
            v-model="pour.technique.gramsPerSecond"
            :label="t('pours.flowRate')"
            unit="g/s"
            optional
          />
        </div>
        <label v-if="pour.technique.mode === 'advanced'" class="field">
          <span class="label">{{ t('pours.note') }}</span>
          <input v-model="pour.technique.note" type="text" autocomplete="off" />
        </label>
        <label class="check">
          <input type="checkbox" :checked="pour.technique.mode === 'advanced'" @change="toggleAdvanced(pour)" />
          <span>{{ t('pours.advanced') }}</span>
        </label>
        <p v-for="warning in warningsFor(index)" :key="warning.type" class="warning">
          {{ t(`warnings.${warning.type}`) }}
        </p>
      </li>
    </ol>
    <p v-if="totalWarning" class="warning" role="status">
      {{
        t('warnings.lastTargetDiffersFromWater', {
          target: grams(pours.at(-1)?.targetGrams ?? NaN),
          water: grams(waterGrams),
        })
      }}
    </p>
    <button type="button" @click="add">+ {{ t('pours.add') }}</button>
  </div>
</template>

<style scoped>
ol {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
h3 {
  margin: 0;
}
.tools {
  display: flex;
  margin-left: auto;
}
</style>
