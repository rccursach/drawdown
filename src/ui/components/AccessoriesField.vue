<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Id } from '@/domain/entities'
import { useCatalogStore } from '../stores/catalog'
import OptionPicker from './OptionPicker.vue'

/** Any number of accessories. The picker adds one at a time. */
const model = defineModel<Id[]>({ required: true })
const { t } = useI18n()
const catalog = useCatalogStore()
const root = ref<HTMLElement>()

const add = (id: Id | null) => {
  if (id !== null) model.value = [...model.value, id]
}
const remove = (id: Id) => {
  model.value = model.value.filter((chosen) => chosen !== id)
  // The button that had the focus is gone.
  root.value?.querySelector<HTMLButtonElement>('button.picker')?.focus()
}
// An added accessory can be deleted from the catalog while it is chosen here.
watch(
  () => catalog.byId,
  (byId) => {
    if (model.value.some((id) => !byId.has(id))) model.value = model.value.filter((id) => byId.has(id))
  },
)
</script>

<template>
  <div ref="root">
    <OptionPicker
      :model-value="null"
      kind="accessory"
      :label="t('brews.accessories')"
      :placeholder="t('brews.addAccessory')"
      :exclude="model"
      @update:model-value="add"
    />
    <ul v-if="model.length" :aria-label="t('brews.accessories')">
      <li v-for="id in model" :key="id">
        <span>{{ catalog.nameOf(id) }}</span>
        <button
          type="button"
          class="icon"
          :aria-label="t('brews.removeAccessory', { name: catalog.nameOf(id) ?? '' })"
          @click="remove(id)"
        >
          ✕
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
ul {
  margin: 0.25rem 0 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-left: 0.75rem;
}
span {
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
