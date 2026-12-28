<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { GEAR_KINDS, type CatalogOption, type Id, type OptionKind } from '@/domain/entities'
import { splitByFavorite } from '@/domain/favorites'
import { usePreferencesStore } from '../stores/preferences'
import { useCatalogStore } from '../stores/catalog'
import { isSameName, matches } from '../search'
import { sortItems } from '../sorting'
import BaseDialog from './BaseDialog.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import OptionRow from './OptionRow.vue'

const props = defineProps<{
  kind: OptionKind
  label: string
  /** Shown while nothing is chosen. */
  placeholder?: string
  /** Options to leave out, such as those already chosen. */
  exclude?: readonly Id[]
}>()
const model = defineModel<Id | null>({ required: true })

const NEW_BRAND = 'new'
const { t } = useI18n()
const catalog = useCatalogStore()
const preferences = usePreferencesStore()
const labelId = useId()
const valueId = useId()

const open = ref(false)
const query = ref('')
const adding = ref(false)
const newName = ref('')
const brandChoice = ref<Id>('')
const newBrandName = ref('')
const deleting = ref<CatalogOption>()
const confirmingDelete = ref(false)
const list = ref<HTMLElement>()

watch(open, () => {
  query.value = ''
  adding.value = false
})

const isGear = computed(() => GEAR_KINDS.some((kind) => kind === props.kind))
const fullName = (option: CatalogOption) => catalog.nameOf(option.id) ?? option.name
const byName = (options: CatalogOption[]) =>
  sortItems(options, (option) => option.name, 'ascending', preferences.preferences.language)

const found = computed(() =>
  catalog
    .ofKind(props.kind)
    .filter((option) => !props.exclude?.includes(option.id) && matches(fullName(option), query.value)),
)
const starred = computed(() => (isGear.value ? splitByFavorite(found.value).starred : []))

/** Gear is grouped by brand in catalog order. Everything else is one list, sorted by name. */
const groups = computed(() => {
  const regular = isGear.value ? splitByFavorite(found.value).regular : byName(found.value)
  if (!isGear.value) return [{ brand: null, options: regular }]
  const byBrand = new Map<Id | null, CatalogOption[]>()
  for (const option of regular) byBrand.set(option.brandId, [...(byBrand.get(option.brandId) ?? []), option])
  return [...byBrand].map(([brandId, options]) => ({
    brand: catalog.nameOf(brandId) ?? t('catalog.noBrand'),
    options,
  }))
})
const canAdd = computed(
  () =>
    query.value.trim() !== '' &&
    !catalog.ofKind(props.kind).some((option) => isSameName(fullName(option), query.value)),
)

const choose = (id: Id | null) => {
  model.value = id
  open.value = false
}
const chooseFirst = () => {
  const first = starred.value[0] ?? groups.value[0]?.options[0]
  if (query.value.trim() !== '' && first) choose(first.id)
}

const startAdding = async () => {
  if (!isGear.value) {
    choose((await catalog.add(props.kind, query.value)).id)
    return
  }
  newName.value = query.value.trim()
  brandChoice.value = ''
  newBrandName.value = ''
  adding.value = true
}
const addGear = async () => {
  if (newName.value.trim() === '') return
  let brandId: Id | null = brandChoice.value || null
  if (brandId === NEW_BRAND) {
    const name = newBrandName.value.trim()
    brandId = name === '' ? null : (await catalog.add('brand', name)).id
  }
  choose((await catalog.add(props.kind, newName.value, brandId)).id)
}

const askToDelete = (option: CatalogOption) => {
  deleting.value = option
  confirmingDelete.value = true
}
const remove = async () => {
  const id = deleting.value?.id
  if (!id) return
  await catalog.remove(id)
  if (model.value === id) model.value = null
}

/** Arrow keys move between options, as in a native dropdown. */
const move = (step: 1 | -1) => {
  const buttons = [...(list.value?.querySelectorAll<HTMLButtonElement>('button.option') ?? [])]
  const current = buttons.indexOf(document.activeElement?.closest('li')?.querySelector('button.option') as HTMLButtonElement)
  buttons[Math.min(buttons.length - 1, Math.max(0, current + step))]?.focus()
}
</script>

<template>
  <div class="field">
    <span :id="labelId" class="label">{{ label }}</span>
    <button
      type="button"
      class="picker"
      :class="{ empty: !catalog.nameOf(model) }"
      aria-haspopup="dialog"
      :aria-labelledby="`${labelId} ${valueId}`"
      @click="open = true"
    >
      <span :id="valueId">{{ catalog.nameOf(model) ?? placeholder ?? t('catalog.choose') }}</span>
      <span aria-hidden="true">▾</span>
    </button>

    <BaseDialog v-model:open="open" :title="label">
      <form v-if="adding" class="stack" @submit.prevent="addGear">
        <label class="field">
          <span class="label">{{ t('catalog.name') }}</span>
          <input v-model="newName" type="text" required autocomplete="off" />
        </label>
        <label class="field">
          <span class="label">{{ t('catalog.brand') }}</span>
          <select v-model="brandChoice">
            <option value="">{{ t('catalog.noBrand') }}</option>
            <option :value="NEW_BRAND">{{ t('catalog.newBrand') }}</option>
            <option v-for="brand in byName(catalog.ofKind('brand'))" :key="brand.id" :value="brand.id">
              {{ brand.name }}
            </option>
          </select>
        </label>
        <label v-if="brandChoice === NEW_BRAND" class="field">
          <span class="label">{{ t('catalog.brandName') }}</span>
          <input v-model="newBrandName" type="text" required autocomplete="off" />
        </label>
        <div class="actions">
          <button type="button" @click="adding = false">{{ t('common.cancel') }}</button>
          <button type="submit" class="primary">{{ t('common.save') }}</button>
        </div>
      </form>

      <div v-else class="stack" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)">
        <input
          v-model="query"
          type="search"
          autofocus
          autocomplete="off"
          :placeholder="t('catalog.search')"
          :aria-label="t('catalog.search')"
          @keydown.enter.prevent="chooseFirst"
        />
        <button v-if="canAdd" type="button" @click="startAdding">
          {{ t('catalog.add', { name: query.trim() }) }}
        </button>
        <button v-if="model && !query" type="button" @click="choose(null)">{{ t('catalog.clear') }}</button>

        <div ref="list" class="options">
          <template v-if="starred.length">
            <h3>{{ t('catalog.favorites') }}</h3>
            <ul>
              <OptionRow
                v-for="option in starred"
                :key="option.id"
                :option="option"
                :name="fullName(option)"
                :selected="option.id === model"
                can-star
                @choose="choose(option.id)"
                @star="catalog.toggleFavorite(option.id)"
                @remove="askToDelete(option)"
              />
            </ul>
            <hr />
          </template>
          <template v-for="group in groups" :key="group.brand ?? ''">
            <h3 v-if="group.brand">{{ group.brand }}</h3>
            <ul>
              <OptionRow
                v-for="option in group.options"
                :key="option.id"
                :option="option"
                :name="fullName(option)"
                :short-name="option.name"
                :selected="option.id === model"
                :can-star="isGear"
                @choose="choose(option.id)"
                @star="catalog.toggleFavorite(option.id)"
                @remove="askToDelete(option)"
              />
            </ul>
          </template>
          <p v-if="found.length === 0" class="muted">{{ t('catalog.noMatch') }}</p>
        </div>
      </div>
    </BaseDialog>

    <ConfirmDialog
      v-model:open="confirmingDelete"
      :title="t('catalog.deleteTitle', { name: deleting ? deleting.name : '' })"
      :text="t('catalog.deleteText')"
      @confirm="remove"
    />
  </div>
</template>

<style scoped>
.picker {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  width: 100%;
  font-weight: 400;
  text-align: left;
}
.picker.empty > :first-child {
  color: var(--muted);
}
.options {
  max-height: 55dvh;
  overflow-y: auto;
}
/* The dialog itself scrolls then: there is no room for a list inside it. */
:root[data-keyboard] .options {
  max-height: none;
}
h3 {
  margin: 0.75rem 0 0.25rem;
  color: var(--muted);
  font-size: 0.85rem;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
hr {
  margin: 0.75rem 0;
  border: 0;
  border-top: 1px solid var(--line-strong);
}
</style>
