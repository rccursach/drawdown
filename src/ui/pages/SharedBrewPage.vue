<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { displayName } from '@/domain/catalog/displayName'
import type { Id } from '@/domain/entities'
import BackLink from '../components/BackLink.vue'
import BrewDetails from '../components/BrewDetails.vue'
import ErrorList from '../components/ErrorList.vue'
import LoadStatus from '../components/LoadStatus.vue'
import ScoreBadge from '../components/ScoreBadge.vue'
import { formatDateTime, formatDay } from '../format'
import { useCatalogStore } from '../stores/catalog'
import { usePreferencesStore } from '../stores/preferences'
import { useLoad } from '../useLoad'
import { useSave } from '../useSave'
import { useUseCases } from '../useCases'

const props = defineProps<{ data: string }>()
const { t } = useI18n()
const router = useRouter()
const { openShare, importShare, listBeans } = useUseCases()
const catalog = useCatalogStore()
const preferences = usePreferencesStore()
const { errors, saving, run } = useSave()

const NEW_BEAN = ''
const target = ref<Id>(NEW_BEAN)
const newBeanName = ref('')

const { data: opened, failure } = useLoad(async () => {
  const [share, beans] = await Promise.all([openShare(props.data), listBeans()])
  const name = share.bean?.name ?? ''
  newBeanName.value = name
  // Most likely the same coffee. The reader can still choose another.
  target.value = beans.find((bean) => bean.name.toLowerCase() === name.toLowerCase())?.id ?? NEW_BEAN
  return { ...share, beans: beans.sort((a, b) => a.name.localeCompare(b.name)) }
})

const language = computed(() => preferences.preferences.language)
/** Includes the options that only exist in the link so far. */
const optionsById = computed(
  () => new Map([...catalog.byId, ...(opened.value?.newOptions ?? []).map((option) => [option.id, option] as const)]),
)
const nameOf = (id: Id | null) => displayName(id, optionsById.value)

const beanFacts = computed(() => {
  const bean = opened.value?.bean
  if (!bean) return []
  return [
    { label: t('beans.roaster'), value: nameOf(bean.roasterId) },
    { label: t('beans.variety'), value: nameOf(bean.varietyId) },
    { label: t('beans.process'), value: nameOf(bean.processId) },
    { label: t('beans.roastDate'), value: bean.roastDate && formatDay(bean.roastDate, language.value) },
  ].filter(({ value }) => value)
})

const save = () =>
  run(async () => {
    const brew = await importShare(
      opened.value!.shared,
      target.value === NEW_BEAN ? { newBeanName: newBeanName.value } : { beanId: target.value },
    )
    await catalog.load()
    await router.replace({ name: 'brew', params: { brewId: brew.id } })
  })
</script>

<template>
  <LoadStatus v-if="!opened" :failure="failure" />
  <div v-else class="stack">
    <div>
      <BackLink />
      <p class="muted">{{ t('share.heading') }}</p>
      <div class="page-title">
        <h1>{{ opened.bean?.name ?? formatDateTime(opened.brew.brewedAt, language) }}</h1>
        <ScoreBadge v-if="opened.shared.tasting" :score="opened.brew.score" class="big" />
      </div>
      <p v-if="opened.bean" class="muted">{{ formatDateTime(opened.brew.brewedAt, language) }}</p>
    </div>

    <dl v-if="beanFacts.length" class="facts">
      <div v-for="fact in beanFacts" :key="fact.label">
        <dt>{{ fact.label }}</dt>
        <dd>{{ fact.value }}</dd>
      </div>
    </dl>
    <BrewDetails :brew="opened.brew" :name-of="nameOf" />

    <form class="card stack" @submit.prevent="save">
      <div>
        <h2>{{ t('share.importTitle') }}</h2>
        <p class="muted">{{ t('share.importText') }}</p>
      </div>
      <label v-if="opened.beans.length" class="field">
        <span class="label">{{ t('share.bean') }}</span>
        <select v-model="target">
          <option :value="NEW_BEAN">{{ t('share.newBean') }}</option>
          <option v-for="bean in opened.beans" :key="bean.id" :value="bean.id">{{ bean.name }}</option>
        </select>
      </label>
      <label v-if="target === NEW_BEAN" class="field">
        <span class="label">{{ t('share.beanName') }}</span>
        <input v-model="newBeanName" type="text" autocomplete="off" />
      </label>
      <ErrorList :errors="errors" />
      <button type="submit" class="primary" :disabled="saving">{{ t('share.import') }}</button>
    </form>
  </div>
</template>

<style scoped>
.page-title {
  margin: 0;
}
.big {
  font-size: 1.4rem;
}
</style>
