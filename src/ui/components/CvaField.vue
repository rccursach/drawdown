<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import {
  MAIN_TASTES,
  MOUTHFEEL_DESCRIPTORS,
  OLFACTORY_GROUPS,
  type CvaAssessment,
  type OlfactoryDescriptor,
} from '@/domain/entities'
import { CVA_MAX_SELECTED } from '@/domain/limits'
import { CVA_ATTRIBUTES } from './cvaAttributes'
import ChipsField from './ChipsField.vue'
import IntensityField from './IntensityField.vue'

const cva = defineModel<CvaAssessment>({ required: true })
const { t } = useI18n()
const olfactoryGroups: readonly (readonly OlfactoryDescriptor[])[] = OLFACTORY_GROUPS
</script>

<template>
  <div v-for="attribute in CVA_ATTRIBUTES" :key="attribute" class="attribute stack">
    <IntensityField v-model="cva[attribute].intensity" :label="t(`cva.${attribute}`)" />
    <ChipsField
      v-if="attribute === 'aroma' || attribute === 'flavor'"
      v-model="cva[attribute].descriptors"
      :label="t('cva.descriptors')"
      :groups="olfactoryGroups"
      :max="CVA_MAX_SELECTED.olfactory"
      :name-of="(option) => t(`olfactory.${option}`)"
    />
    <ChipsField
      v-if="attribute === 'flavor'"
      v-model="cva.flavor.mainTastes"
      :label="t('cva.mainTastes')"
      :groups="[MAIN_TASTES]"
      :max="CVA_MAX_SELECTED.mainTastes"
      :name-of="(option) => t(`mainTastes.${option}`)"
    />
    <ChipsField
      v-if="attribute === 'mouthfeel'"
      v-model="cva.mouthfeel.descriptors"
      :label="t('cva.descriptors')"
      :groups="[MOUTHFEEL_DESCRIPTORS]"
      :max="CVA_MAX_SELECTED.mouthfeel"
      :name-of="(option) => t(`mouthfeel.${option}`)"
    />
    <label class="field">
      <span class="label">{{ t('cva.notesOn', { name: t(`cva.${attribute}`) }) }}</span>
      <textarea v-model="cva[attribute].notes" rows="2" />
    </label>
  </div>
</template>

<style scoped>
.attribute {
  padding-top: 1rem;
  border-top: 1px solid var(--line);
}
</style>
