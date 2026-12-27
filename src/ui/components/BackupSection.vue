<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Backup, ImportMode } from '@/application/ports'
import { formatDateTime } from '../format'
import { useCatalogStore } from '../stores/catalog'
import { usePreferencesStore } from '../stores/preferences'
import { useSave } from '../useSave'
import { useUseCases } from '../useCases'
import BaseDialog from './BaseDialog.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import ErrorList from './ErrorList.vue'

const { t } = useI18n()
const { exportBackup, readBackup, importBackup, listBeans } = useUseCases()
const catalog = useCatalogStore()
const preferences = usePreferencesStore()
const { errors, run } = useSave()

const fileInput = ref<HTMLInputElement>()
const backup = ref<Backup>()
const choosing = ref(false)
const confirmingReplace = ref(false)
const beansHere = ref(0)
const message = ref('')

const found = computed(() =>
  backup.value
    ? t('backup.found', {
        beans: t('backup.beans', backup.value.beans.length),
        brews: t('backup.brews', backup.value.brews.length),
        date: formatDateTime(backup.value.exportedAt, preferences.preferences.language),
      })
    : '',
)

const download = () =>
  run(async () => {
    message.value = ''
    const url = URL.createObjectURL(new Blob([await exportBackup()], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `drawdown-${new Date().toLocaleDateString('sv')}.json`
    anchor.click()
    // Some browsers read the file only after the click has been handled.
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  })

const open = (event: Event) =>
  run(async () => {
    message.value = ''
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    const text = await file.text()
    input.value = '' // So that choosing the same file again counts as a change.
    backup.value = await readBackup(text)
    choosing.value = true
  })

const askToReplace = () =>
  run(async () => {
    beansHere.value = (await listBeans()).length
    choosing.value = false
    confirmingReplace.value = true
  })

const load = (mode: ImportMode) =>
  run(async () => {
    choosing.value = false
    await importBackup(backup.value!, mode)
    await Promise.all([catalog.load(), preferences.refresh()])
    message.value = t('backup.imported')
  })
</script>

<template>
  <section>
    <h2>{{ t('backup.title') }}</h2>
    <p>{{ t('backup.text') }}</p>
    <div class="actions">
      <button type="button" @click="download">{{ t('backup.export') }}</button>
      <button type="button" @click="fileInput?.click()">{{ t('backup.import') }}</button>
      <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="open" />
    </div>
    <p v-if="message" role="status">✓ {{ message }}</p>
    <ErrorList :errors="errors" />

    <BaseDialog v-model:open="choosing" :title="t('backup.import')">
      <p>{{ found }}</p>
      <div class="choice">
        <button type="button" class="primary" @click="load('merge')">{{ t('backup.merge') }}</button>
        <p class="muted">{{ t('backup.mergeText') }}</p>
      </div>
      <div class="choice">
        <button type="button" class="danger" @click="askToReplace">{{ t('backup.replace') }}</button>
        <p class="muted">{{ t('backup.replaceText') }}</p>
      </div>
    </BaseDialog>
    <ConfirmDialog
      v-model:open="confirmingReplace"
      :title="t('backup.replaceTitle')"
      :text="t('backup.replaceConfirm', beansHere)"
      :action="t('backup.replaceAction')"
      @confirm="load('replace')"
    />
  </section>
</template>

<style scoped>
.choice button {
  width: 100%;
}
</style>
