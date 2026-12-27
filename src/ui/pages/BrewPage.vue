<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRouter } from 'vue-router'
import type { Id } from '@/domain/entities'
import BrewDetails from '../components/BrewDetails.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import ErrorList from '../components/ErrorList.vue'
import LoadStatus from '../components/LoadStatus.vue'
import ScoreBadge from '../components/ScoreBadge.vue'
import ShareDialog from '../components/ShareDialog.vue'
import { formatDateTime } from '../format'
import { useCatalogStore } from '../stores/catalog'
import { usePreferencesStore } from '../stores/preferences'
import { useLoad } from '../useLoad'
import { useSave } from '../useSave'
import { useUseCases } from '../useCases'

const props = defineProps<{ brewId: Id }>()
const { t } = useI18n()
const router = useRouter()
const { getBrew, getBean, useAsTemplate: saveAsTemplate, deleteBrew } = useUseCases()
const catalog = useCatalogStore()
const preferences = usePreferencesStore()
const { errors, run } = useSave()
const { data, failure } = useLoad(async () => {
  const brew = await getBrew(props.brewId)
  return { brew, bean: await getBean(brew.beanId) }
})
const confirmingDelete = ref(false)
const templateSaved = ref(false)
const sharing = ref(false)

const language = computed(() => preferences.preferences.language)

const promote = () =>
  run(async () => {
    await saveAsTemplate(props.brewId)
    templateSaved.value = true
  })
const remove = () =>
  run(async () => {
    await deleteBrew(props.brewId)
    await router.replace({ name: 'bean', params: { beanId: data.value!.bean.id } })
  })
</script>

<template>
  <LoadStatus v-if="!data" :failure="failure" />
  <div v-else class="stack">
    <div>
      <RouterLink :to="{ name: 'bean', params: { beanId: data.bean.id } }" class="back">
        ← {{ data.bean.name }}
      </RouterLink>
      <div class="page-title">
        <h1>{{ formatDateTime(data.brew.brewedAt, language) }}</h1>
        <ScoreBadge :score="data.brew.score" class="big" />
      </div>
    </div>

    <BrewDetails :brew="data.brew" :name-of="catalog.nameOf" />

    <ErrorList :errors="errors" />
    <p v-if="templateSaved" role="status">✓ {{ t('brews.templateSaved') }}</p>
    <div class="actions">
      <RouterLink
        :to="{ name: 'newBrew', params: { beanId: data.bean.id }, query: { from: brewId } }"
        class="button primary"
      >
        {{ t('brews.again') }}
      </RouterLink>
      <RouterLink :to="{ name: 'editBrew', params: { brewId } }" class="button">{{ t('common.edit') }}</RouterLink>
      <button type="button" @click="sharing = true">{{ t('share.open') }}</button>
      <button type="button" @click="promote">{{ t('brews.useAsTemplate') }}</button>
      <button type="button" class="danger" @click="confirmingDelete = true">{{ t('common.delete') }}</button>
    </div>
    <ShareDialog v-model:open="sharing" :brew-id="brewId" :title="data.bean.name" />
    <ConfirmDialog
      v-model:open="confirmingDelete"
      :title="t('brews.deleteTitle')"
      :text="t('brews.deleteText')"
      @confirm="remove"
    />
  </div>
</template>

<style scoped>
.back {
  display: inline-block;
  padding: 0.5rem 0;
}
.page-title {
  margin-top: 0;
}
h1 {
  font-size: 1.35rem;
}
.big {
  font-size: 1.4rem;
}
</style>
