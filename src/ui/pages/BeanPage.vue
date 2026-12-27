<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import type { Brew, Id } from '@/domain/entities'
import { formatRatio, ratio } from '@/domain/recipe'
import BackLink from '../components/BackLink.vue'
import LoadStatus from '../components/LoadStatus.vue'
import ScoreBadge from '../components/ScoreBadge.vue'
import SortableList, { type Column } from '../components/SortableList.vue'
import { formatDateTime, formatDay, formatDose, formatDuration } from '../format'
import { useCatalogStore } from '../stores/catalog'
import { usePreferencesStore } from '../stores/preferences'
import { useLoad } from '../useLoad'
import { useUseCases } from '../useCases'

const props = defineProps<{ beanId: Id }>()
const { t } = useI18n()
const { getBean, listBrews } = useUseCases()
const catalog = useCatalogStore()
const preferences = usePreferencesStore()
const { data, failure } = useLoad(async () => ({
  bean: await getBean(props.beanId),
  brews: await listBrews(props.beanId),
}))

const language = computed(() => preferences.preferences.language)
const facts = computed(() => {
  const bean = data.value?.bean
  if (!bean) return []
  return [
    { label: t('beans.roaster'), value: catalog.nameOf(bean.roasterId) },
    { label: t('beans.variety'), value: catalog.nameOf(bean.varietyId) },
    { label: t('beans.process'), value: catalog.nameOf(bean.processId) },
    { label: t('beans.roastDate'), value: bean.roastDate && formatDay(bean.roastDate, language.value) },
  ]
})
const columns = computed<Column<Brew>[]>(() => [
  {
    key: 'date',
    label: t('brews.date'),
    text: (brew) => formatDateTime(brew.brewedAt, language.value),
    sortBy: (brew) => Date.parse(brew.brewedAt),
  },
  {
    key: 'method',
    label: t('brews.method'),
    text: (brew) => catalog.nameOf(brew.recipe.methodId) ?? t('common.none'),
    sortBy: (brew) => catalog.nameOf(brew.recipe.methodId),
  },
  {
    key: 'dose',
    label: t('brews.dose'),
    text: ({ recipe }) => formatDose(recipe.coffeeGrams, recipe.waterGrams, language.value),
    sortBy: ({ recipe }) => recipe.coffeeGrams,
  },
  {
    key: 'ratio',
    label: t('brews.ratio'),
    text: ({ recipe }) => formatRatio(recipe.coffeeGrams, recipe.waterGrams) ?? t('common.none'),
    sortBy: ({ recipe }) => ratio(recipe.coffeeGrams, recipe.waterGrams),
  },
  {
    key: 'time',
    label: t('brews.totalTime'),
    text: ({ recipe }) => formatDuration(recipe.totalSeconds),
    sortBy: ({ recipe }) => recipe.totalSeconds,
  },
  { key: 'score', label: t('brews.score'), text: () => '', sortBy: (brew) => brew.score },
])
</script>

<template>
  <LoadStatus v-if="!data" :failure="failure" />
  <template v-else>
    <BackLink />
    <div class="page-title first">
      <h1>{{ data.bean.name }}</h1>
      <RouterLink :to="{ name: 'editBean', params: { beanId } }" class="button">{{ t('common.edit') }}</RouterLink>
    </div>
    <dl class="facts">
      <div v-for="fact in facts" :key="fact.label">
        <dt>{{ fact.label }}</dt>
        <dd>{{ fact.value || t('common.none') }}</dd>
      </div>
    </dl>
    <div class="page-title">
      <h2>{{ t('brews.title') }}</h2>
      <RouterLink :to="{ name: 'newBrew', params: { beanId } }" class="button primary">{{ t('brews.add') }}</RouterLink>
    </div>
    <p v-if="data.brews.length === 0" class="muted">{{ t('brews.empty') }}</p>
    <SortableList
      v-else
      :caption="t('brews.title')"
      :items="data.brews"
      :columns="columns"
      :link-to="(brew) => ({ name: 'brew', params: { brewId: brew.id } })"
      :initial-sort="{ key: 'date', direction: 'descending' }"
    >
      <template #last="{ item }"><ScoreBadge :score="item.score" /></template>
    </SortableList>
  </template>
</template>

<style scoped>
.first {
  margin-top: 0;
}
</style>
