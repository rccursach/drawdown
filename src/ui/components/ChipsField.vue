<script setup lang="ts" generic="T extends string">
import { useI18n } from 'vue-i18n'

/** Each group is one row. With several groups, the first option of a row is the parent of the rest. */
const props = defineProps<{
  label: string
  groups: readonly (readonly T[])[]
  max: number
  nameOf: (option: T) => string
}>()
const model = defineModel<T[]>({ required: true })
const { t } = useI18n()

const toggle = (option: T) => {
  if (model.value.includes(option)) model.value = model.value.filter((chosen) => chosen !== option)
  else if (model.value.length < props.max) model.value = [...model.value, option]
}
</script>

<template>
  <fieldset class="field">
    <legend class="label">{{ label }} · {{ t('cva.chosen', { n: model.length, max }) }}</legend>
    <div v-for="group in groups" :key="group[0]" class="group">
      <button
        v-for="(option, index) in group"
        :key="option"
        type="button"
        :class="{ parent: groups.length > 1 && index === 0 && group.length > 1 }"
        :aria-pressed="model.includes(option)"
        :disabled="model.length >= max && !model.includes(option)"
        @click="toggle(option)"
      >
        {{ nameOf(option) }}
      </button>
    </div>
  </fieldset>
</template>

<style scoped>
.group {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
button {
  min-height: 2.5rem;
  padding: 0.2rem 0.8rem;
  border-radius: 2rem;
  font-size: 0.95rem;
  font-weight: 400;
}
.parent {
  font-weight: 700;
}
button[aria-pressed='true'] {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--on-accent);
}
</style>
