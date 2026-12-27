<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { BeanInput } from '@/application/beans'
import type { Id } from '@/domain/entities'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import ErrorList from '../components/ErrorList.vue'
import LoadStatus from '../components/LoadStatus.vue'
import OptionPicker from '../components/OptionPicker.vue'
import UpLink from '../components/UpLink.vue'
import { useGoUp } from '../goUp'
import { useLoad } from '../useLoad'
import { useSave } from '../useSave'
import { useUseCases } from '../useCases'

const props = defineProps<{ beanId?: Id }>()
const { t } = useI18n()
const { leaveFor } = useGoUp()
const { getBean, addBean, updateBean, countBrews, deleteBean } = useUseCases()
const { errors, saving, run } = useSave()

const { data, failure } = useLoad(async () => {
  if (!props.beanId) {
    const empty: BeanInput = { name: '', roasterId: null, varietyId: null, processId: null, roastDate: null }
    return { bean: reactive(empty), brewCount: 0 }
  }
  const { name, roasterId, varietyId, processId, roastDate } = await getBean(props.beanId)
  return {
    bean: reactive<BeanInput>({ name, roasterId, varietyId, processId, roastDate }),
    brewCount: await countBrews(props.beanId),
  }
})
const confirmingDelete = ref(false)

const save = () =>
  run(async () => {
    const input = { ...data.value!.bean, roastDate: data.value!.bean.roastDate || null }
    const { id } = props.beanId ? await updateBean(props.beanId, input) : await addBean(input)
    await leaveFor({ name: 'bean', params: { beanId: id } })
  })
const remove = () =>
  run(async () => {
    await deleteBean(props.beanId!)
    await leaveFor({ name: 'beans' })
  })
</script>

<template>
  <h1>{{ t(beanId ? 'beans.edit' : 'beans.new') }}</h1>
  <LoadStatus v-if="!data" :failure="failure" />
  <form v-else class="stack narrow" novalidate @submit.prevent="save">
    <label class="field">
      <span class="label">{{ t('beans.name') }}</span>
      <input v-model="data.bean.name" type="text" required autocomplete="off" />
    </label>
    <OptionPicker v-model="data.bean.roasterId" kind="roaster" :label="t('beans.roaster')" />
    <OptionPicker v-model="data.bean.varietyId" kind="variety" :label="t('beans.variety')" />
    <OptionPicker v-model="data.bean.processId" kind="process" :label="t('beans.process')" />
    <label class="field">
      <span class="label">{{ t('beans.roastDate') }}</span>
      <input v-model="data.bean.roastDate" type="date" />
    </label>
    <ErrorList :errors="errors" />
    <div class="actions">
      <button v-if="beanId" type="button" class="danger" @click="confirmingDelete = true">
        {{ t('common.delete') }}
      </button>
      <UpLink :to="beanId ? { name: 'bean', params: { beanId } } : { name: 'beans' }" class="button">
        {{ t('common.cancel') }}
      </UpLink>
      <button type="submit" class="primary" :disabled="saving">{{ t('common.save') }}</button>
    </div>
    <ConfirmDialog
      v-model:open="confirmingDelete"
      :title="t('beans.deleteTitle')"
      :text="t('beans.deleteText', data.brewCount)"
      @confirm="remove"
    />
  </form>
</template>
