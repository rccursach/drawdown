<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { CatalogOption } from '@/domain/entities'

defineProps<{
  option: CatalogOption
  name: string
  /** Without the brand, when a heading already shows it. */
  shortName?: string
  selected: boolean
  canStar?: boolean
}>()
const emit = defineEmits<{ choose: []; star: []; remove: [] }>()
const { t } = useI18n()
</script>

<template>
  <li>
    <button
      type="button"
      class="option"
      :aria-current="selected || undefined"
      :aria-label="shortName ? name : undefined"
      @click="emit('choose')"
    >
      {{ shortName ?? name }}
    </button>
    <button
      v-if="!option.builtIn"
      type="button"
      class="icon"
      :aria-label="t('catalog.delete', { name })"
      @click="emit('remove')"
    >
      ✕
    </button>
    <button
      v-if="canStar"
      type="button"
      class="icon star"
      :class="{ on: option.favorite === 'starred' }"
      :aria-label="t(option.favorite === 'starred' ? 'catalog.unstar' : 'catalog.star', { name })"
      @click="emit('star')"
    >
      {{ option.favorite === 'starred' ? '★' : '☆' }}
    </button>
  </li>
</template>

<style scoped>
li {
  display: flex;
}
.option {
  flex: 1;
  justify-content: flex-start;
  min-width: 0;
  border-color: transparent;
  background: none;
  font-weight: 400;
  text-align: left;
  overflow-wrap: anywhere;
}
.option:hover,
.option[aria-current] {
  background: var(--selected);
}
.star.on {
  color: var(--accent);
}
</style>
