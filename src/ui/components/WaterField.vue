<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Water } from '@/domain/entities'
import NumberField from './NumberField.vue'

const model = defineModel<Water>({ required: true })
const { t } = useI18n()
</script>

<template>
  <div class="stack">
    <div class="water">
      <label class="field">
        <span class="label">{{ t('water.name') }}</span>
        <input v-model="model.name" type="text" autocomplete="off" />
      </label>
      <NumberField v-model="model.ppm" :label="t('water.minerals')" unit="ppm" optional />
    </div>
    <label class="field">
      <span class="label">{{ t('water.notes') }}</span>
      <input v-model="model.notes" type="text" autocomplete="off" />
    </label>
  </div>
</template>

<style scoped>
.water {
  display: grid;
  grid-template-columns: 1fr 8rem;
  gap: 0.75rem;
}
</style>
