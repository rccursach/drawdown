<script setup lang="ts" generic="T extends number | null">
import { ref, watch } from 'vue'
import { parseNumber } from '../format'

const props = defineProps<{ label: string; unit: string; optional?: boolean }>()
/** NaN while the text is not a number. An empty field is NaN too, or null when it is optional. */
const model = defineModel<T>({ required: true })

const toText = (value: number | null) => (value === null || Number.isNaN(value) ? '' : String(value))
const parse = () => (props.optional && text.value.trim() === '' ? null : parseNumber(text.value)) as T
const text = ref(toText(model.value))

// Follow outside changes without rewriting what is being typed, such as "18.".
watch(model, (value) => {
  if (!Object.is(parse(), value)) text.value = toText(value)
})
const update = () => {
  model.value = parse()
}
</script>

<template>
  <label class="field">
    <span class="label">{{ label }}</span>
    <span class="with-unit">
      <input v-model="text" type="text" inputmode="decimal" autocomplete="off" @input="update" />
      <span aria-hidden="true">{{ unit }}</span>
    </span>
  </label>
</template>
