<script lang="ts">
import type { SortValue } from '../sorting'

export interface Column<T> {
  key: string
  label: string
  text: (item: T) => string
  sortBy: (item: T) => SortValue
}
</script>

<script setup lang="ts" generic="T extends { id: string }">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { type RouteLocationRaw, RouterLink, useRouter } from 'vue-router'
import { sortItems, type SortDirection } from '../sorting'
import { usePreferencesStore } from '../stores/preferences'
import { useMediaQuery } from '../useMediaQuery'

/** A table on wide screens, cards on narrow ones. The first column links to the item. */
const props = defineProps<{
  caption: string
  items: readonly T[]
  columns: readonly Column<T>[]
  linkTo: (item: T) => RouteLocationRaw
  initialSort: { key: string; direction: SortDirection }
}>()
/** The slot replaces the text of the last column, which sits on the right of a card. */
defineSlots<{ last?: (props: { item: T }) => unknown }>()

const { t } = useI18n()
const preferences = usePreferencesStore()
const isWide = useMediaQuery('(min-width: 48rem)')
const sortKey = ref(props.initialSort.key)
const direction = ref<SortDirection>(props.initialSort.direction)

const sorted = computed(() => {
  const column = props.columns.find(({ key }) => key === sortKey.value)
  if (!column) return props.items
  return sortItems(props.items, column.sortBy, direction.value, preferences.preferences.language)
})
const middle = computed(() => props.columns.slice(1, -1))
const last = computed(() => props.columns.at(-1)!)

const flip = () => {
  direction.value = direction.value === 'ascending' ? 'descending' : 'ascending'
}
const sortBy = (key: string) => {
  if (sortKey.value === key) return flip()
  sortKey.value = key
  direction.value = 'ascending'
}
/** Empty values are left out of cards. */
const summary = (item: T) =>
  middle.value.filter((column) => column.sortBy(item) !== null).map((column) => column.text(item))

const router = useRouter()
/** For a click beside the link. The link itself, which keyboards use, works on its own. */
const openRow = (event: MouseEvent, item: T) => {
  if (!(event.target as Element).closest('a')) void router.push(props.linkTo(item))
}
</script>

<template>
  <table v-if="isWide">
    <caption class="visually-hidden">{{ caption }}</caption>
    <thead>
      <tr>
        <th
          v-for="column in columns"
          :key="column.key"
          scope="col"
          :aria-sort="column.key === sortKey ? direction : undefined"
        >
          <button type="button" @click="sortBy(column.key)">
            {{ column.label }}
            <span aria-hidden="true">{{ column.key !== sortKey ? '' : direction === 'ascending' ? '▲' : '▼' }}</span>
          </button>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="item in sorted" :key="item.id" @click="openRow($event, item)">
        <td v-for="(column, index) in columns" :key="column.key">
          <RouterLink v-if="index === 0" :to="linkTo(item)">{{ column.text(item) }}</RouterLink>
          <slot v-else-if="column === last" name="last" :item="item">{{ column.text(item) }}</slot>
          <template v-else>{{ column.text(item) }}</template>
        </td>
      </tr>
    </tbody>
  </table>

  <div v-else class="stack">
    <div class="sort">
      <label>
        <span>{{ t('list.sortBy') }}</span>
        <select v-model="sortKey">
          <option v-for="column in columns" :key="column.key" :value="column.key">{{ column.label }}</option>
        </select>
      </label>
      <button type="button" class="icon" :aria-label="t(`list.${direction}`)" @click="flip">
        {{ direction === 'ascending' ? '▲' : '▼' }}
      </button>
    </div>
    <ul :aria-label="caption">
      <li v-for="item in sorted" :key="item.id" class="card">
        <div>
          <RouterLink :to="linkTo(item)">{{ columns[0]?.text(item) }}</RouterLink>
          <p v-if="summary(item).length" class="muted">{{ summary(item).join(' · ') }}</p>
        </div>
        <span class="last">
          <slot name="last" :item="item">{{ last.sortBy(item) === null ? '' : last.text(item) }}</slot>
        </span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
table {
  width: 100%;
  border-collapse: collapse;
}
th {
  padding: 0;
  text-align: left;
}
th button {
  justify-content: flex-start;
  gap: 0.4rem;
  width: 100%;
  padding: 0 0.75rem;
  border: 0;
  background: none;
  color: var(--muted);
}
th[aria-sort] button {
  color: var(--text);
}
td {
  padding: 0.85rem 0.75rem;
  border-top: 1px solid var(--line);
}
th:last-child button {
  justify-content: flex-end;
}
td:last-child {
  text-align: right;
}
tbody tr {
  cursor: pointer;
}
a {
  color: inherit;
  font-weight: 600;
  text-decoration: none;
  overflow-wrap: anywhere;
}
/*
 * On a card, the link covers all of it. Never do this in a table: Safari ignores
 * "position: relative" on rows, so the link would cover the whole page.
 */
li {
  position: relative;
}
li a::after {
  position: absolute;
  inset: 0;
  border-radius: var(--radius);
  content: '';
}
li a:focus-visible {
  outline: none;
}
li a:focus-visible::after {
  outline: 3px solid var(--focus);
}
tbody tr:hover,
li:hover {
  background: var(--selected);
}
ul {
  display: grid;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
li p {
  margin: 0.2rem 0 0;
}
.last {
  flex-shrink: 0;
  color: var(--muted);
  font-size: 0.95rem;
}
.sort,
.sort label {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.sort label {
  flex: 1;
  color: var(--muted);
  white-space: nowrap;
}
</style>
