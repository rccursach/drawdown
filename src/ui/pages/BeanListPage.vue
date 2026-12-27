<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import type { Bean, Id } from '@/domain/entities'
import LoadStatus from '../components/LoadStatus.vue'
import SortableList, { type Column } from '../components/SortableList.vue'
import { formatDay } from '../format'
import { useCatalogStore } from '../stores/catalog'
import { usePreferencesStore } from '../stores/preferences'
import { useLoad } from '../useLoad'
import { useUseCases } from '../useCases'

const { t } = useI18n()
const { listBeans } = useUseCases()
const catalog = useCatalogStore()
const preferences = usePreferencesStore()
const { data: beans, failure } = useLoad(listBeans)

const optionColumn = (key: string, label: string, idOf: (bean: Bean) => Id | null): Column<Bean> => ({
  key,
  label,
  text: (bean) => catalog.nameOf(idOf(bean)) ?? t('common.none'),
  sortBy: (bean) => catalog.nameOf(idOf(bean)),
})
const columns = computed<Column<Bean>[]>(() => [
  { key: 'name', label: t('beans.name'), text: (bean) => bean.name, sortBy: (bean) => bean.name },
  optionColumn('roaster', t('beans.roaster'), (bean) => bean.roasterId),
  optionColumn('variety', t('beans.variety'), (bean) => bean.varietyId),
  optionColumn('process', t('beans.process'), (bean) => bean.processId),
  {
    key: 'roastDate',
    label: t('beans.roastDate'),
    text: (bean) => (bean.roastDate ? formatDay(bean.roastDate, preferences.preferences.language) : t('common.none')),
    sortBy: (bean) => bean.roastDate,
  },
])
</script>

<template>
  <div class="page-title">
    <h1>{{ t('beans.title') }}</h1>
    <RouterLink :to="{ name: 'newBean' }" class="button primary">{{ t('beans.add') }}</RouterLink>
  </div>
  <LoadStatus v-if="!beans" :failure="failure" />
  <p v-else-if="beans.length === 0" class="muted">{{ t('beans.empty') }}</p>
  <SortableList
    v-else
    :caption="t('beans.title')"
    :items="beans"
    :columns="columns"
    :link-to="(bean) => ({ name: 'bean', params: { beanId: bean.id } })"
    :initial-sort="{ key: 'name', direction: 'ascending' }"
  />
</template>
