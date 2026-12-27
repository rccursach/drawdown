<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BaseDialog from './BaseDialog.vue'

/** The action is "Delete" unless it says otherwise. */
defineProps<{ title: string; text: string; action?: string }>()
const emit = defineEmits<{ confirm: [] }>()
const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()

const confirm = () => {
  open.value = false
  emit('confirm')
}
</script>

<template>
  <BaseDialog v-model:open="open" :title="title">
    <p>{{ text }}</p>
    <div class="actions">
      <button type="button" @click="open = false">{{ t('common.cancel') }}</button>
      <button type="button" class="danger" @click="confirm">{{ action ?? t('common.delete') }}</button>
    </div>
  </BaseDialog>
</template>
