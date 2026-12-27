<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { COLOR_MODES } from '@/domain/preferences'
import BackLink from '../components/BackLink.vue'
import BackupSection from '../components/BackupSection.vue'
import ErrorList from '../components/ErrorList.vue'
import SegmentedField from '../components/SegmentedField.vue'
import { usePreferencesStore } from '../stores/preferences'
import { useSave } from '../useSave'
import { useUseCases } from '../useCases'

const { t } = useI18n()
const { resetTemplate } = useUseCases()
const { preferences } = usePreferencesStore()
const { errors, run } = useSave()
const templateReset = ref(false)

const colorModes = computed(() => COLOR_MODES.map((value) => ({ value, label: t(`settings.${value}`) })))
const languages = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
] as const

const reset = () =>
  run(async () => {
    await resetTemplate()
    templateReset.value = true
  })
</script>

<template>
  <BackLink />
  <h1 class="first">{{ t('settings.title') }}</h1>
  <div class="stack narrow">
    <SegmentedField v-model="preferences.colorMode" :label="t('settings.colorMode')" :options="colorModes" />
    <SegmentedField v-model="preferences.language" :label="t('settings.language')" :options="languages" />
    <label class="check">
      <input v-model="preferences.alwaysShowAdvanced" type="checkbox" />
      <span>{{ t('settings.alwaysShowAdvanced') }}</span>
    </label>
    <section>
      <h2>{{ t('settings.template') }}</h2>
      <p>{{ t('settings.templateText') }}</p>
      <button type="button" @click="reset">{{ t('settings.resetTemplate') }}</button>
      <p v-if="templateReset" role="status">✓ {{ t('settings.templateReset') }}</p>
      <ErrorList :errors="errors" />
    </section>
    <BackupSection />
  </div>
</template>

<style scoped>
.first {
  margin-top: 0;
}
</style>
