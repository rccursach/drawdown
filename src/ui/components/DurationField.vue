<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { parseNumber } from '../format'

defineProps<{ label: string }>()
/** Seconds. NaN while either part is not a number. */
const model = defineModel<number>({ required: true })

const { t } = useI18n()
const labelId = useId()
const minutes = ref('')
const seconds = ref('')

const show = (value: number) => {
  if (Number.isNaN(value)) return
  minutes.value = String(Math.floor(value / 60))
  seconds.value = String(value % 60).padStart(2, '0')
}
// An empty part counts as zero, so that clearing it to retype is not an error.
const read = () => {
  const [m, s] = [minutes.value, seconds.value].map((text) => (text.trim() === '' ? 0 : parseNumber(text)))
  return m! * 60 + s!
}
show(model.value)

watch(model, (value) => {
  if (!Object.is(read(), value)) show(value)
})
const update = () => {
  model.value = read()
}
</script>

<template>
  <div class="field" role="group" :aria-labelledby="labelId">
    <span :id="labelId" class="label">{{ label }}</span>
    <span class="with-unit duration">
      <input
        v-model="minutes"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        :aria-label="t('recipe.minutes')"
        @input="update"
        @focus="($event.target as HTMLInputElement).select()"
        @blur="show(model)"
      />
      <span aria-hidden="true">:</span>
      <input
        v-model="seconds"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        :aria-label="t('recipe.seconds')"
        @input="update"
        @focus="($event.target as HTMLInputElement).select()"
        @blur="show(model)"
      />
    </span>
  </div>
</template>

<style scoped>
.duration input:first-child {
  text-align: right;
}
</style>
