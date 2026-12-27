<script setup lang="ts" generic="T extends string">
import { useId } from 'vue'

defineProps<{ label: string; options: readonly { value: T; label: string }[]; hideLabel?: boolean }>()
const model = defineModel<T>({ required: true })
const name = useId()
</script>

<template>
  <fieldset class="field">
    <legend class="label" :class="{ 'visually-hidden': hideLabel }">{{ label }}</legend>
    <div class="segments">
      <label v-for="option in options" :key="option.value">
        <input v-model="model" type="radio" class="visually-hidden" :name="name" :value="option.value" />
        <span>{{ option.label }}</span>
      </label>
    </div>
  </fieldset>
</template>

<style scoped>
.segments {
  display: flex;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius);
  overflow: hidden;
}
label {
  position: relative;
  flex: 1;
}
label span {
  display: grid;
  place-items: center;
  height: 100%;
  min-height: 2.75rem;
  padding: 0 0.5rem;
  background: var(--control);
  text-align: center;
  cursor: pointer;
}
input:checked + span {
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 600;
}
input:focus-visible + span {
  outline: 3px solid var(--focus);
  outline-offset: -3px;
}
</style>
