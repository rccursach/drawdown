<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { CVA_INTENSITY } from '@/domain/limits'
import { sliderFill } from '../format'

defineProps<{ label: string }>()
/** Null until the slider is touched. */
const model = defineModel<number | null>({ required: true })
const { t } = useI18n()

/** Where the thumb rests while there is no value. */
const RESTING = 7

const set = (event: Event) => {
  model.value = Number((event.target as HTMLInputElement).value)
}
</script>

<template>
  <div class="field">
    <div class="top">
      <span class="name">{{ label }}</span>
      <output :class="model === null ? 'muted' : 'readout'">
        {{ model === null ? t('cva.notRated') : `${model}/${CVA_INTENSITY.max}` }}
      </output>
      <button
        type="button"
        class="icon"
        :disabled="model === null"
        :aria-label="t('cva.clear', { name: label })"
        @click="model = null"
      >
        ✕
      </button>
    </div>
    <!-- The click handler catches a tap exactly where the thumb rests, which is not an input event. -->
    <input
      type="range"
      :class="{ untouched: model === null }"
      :min="CVA_INTENSITY.min"
      :max="CVA_INTENSITY.max"
      :value="model ?? RESTING"
      :style="sliderFill(model ?? CVA_INTENSITY.min, CVA_INTENSITY)"
      :aria-label="t('cva.intensityOf', { name: label })"
      :aria-valuetext="model === null ? t('cva.notRated') : String(model)"
      @input="set"
      @click="set"
    />
    <div class="scale muted" aria-hidden="true">
      <span>{{ t('cva.low') }}</span><span>{{ t('cva.medium') }}</span><span>{{ t('cva.high') }}</span>
    </div>
  </div>
</template>

<style scoped>
.top {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.name {
  font-weight: 700;
}
output {
  margin-left: auto;
}
.readout {
  font-size: 1.25rem;
}
input {
  width: 100%;
}
.untouched {
  opacity: 0.45;
}
.scale {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-top: -0.6rem;
  font-size: 0.8rem;
  text-align: center;
}
</style>
