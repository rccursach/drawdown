<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Brew } from '@/domain/entities'
import { cvaFacts, tdsFacts, waterFacts } from '../brewFacts'
import AdvancedSection from './AdvancedSection.vue'

/** Read-only water, TDS and CVA. Shows nothing when a brew has none of them. */
const props = defineProps<{ brew: Pick<Brew, 'recipe' | 'tds' | 'cva'> }>()
const { t } = useI18n()

const water = computed(() => waterFacts(props.brew.recipe))
const tds = computed(() => tdsFacts(props.brew))
const attributes = computed(() => cvaFacts(props.brew.cva))
const summary = computed(() =>
  [water.value?.text, tds.value && `${t('tds.yield')} ${tds.value.yield}`, attributes.value.length > 0 && 'CVA']
    .filter(Boolean)
    .join(', '),
)
</script>

<template>
  <AdvancedSection v-if="water || tds || attributes.length" :summary="summary">
    <dl v-if="water" class="facts">
      <div>
        <dt>{{ t('recipe.water') }}</dt>
        <dd>{{ water.text || t('common.none') }}</dd>
      </div>
      <div v-if="water.notes">
        <dt>{{ t('water.notes') }}</dt>
        <dd class="notes">{{ water.notes }}</dd>
      </div>
    </dl>
    <dl v-if="tds" class="facts">
      <div>
        <dt>{{ t('tds.tds') }}</dt>
        <dd>{{ tds.percent }}</dd>
      </div>
      <div>
        <dt>{{ t('tds.yield') }}</dt>
        <dd>{{ tds.yield }}</dd>
      </div>
      <div>
        <dt>{{ t('tds.beverage') }}</dt>
        <dd>{{ tds.beverage }}</dd>
      </div>
    </dl>
    <dl v-if="attributes.length" class="cva">
      <div v-for="attribute in attributes" :key="attribute.key">
        <dt>
          {{ t(`cva.${attribute.key}`) }}
          <span v-if="attribute.intensity !== null">{{ attribute.intensity }}</span>
        </dt>
        <dd v-if="attribute.descriptors" class="muted">{{ attribute.descriptors }}</dd>
        <dd v-if="attribute.notes" class="notes">{{ attribute.notes }}</dd>
      </div>
    </dl>
  </AdvancedSection>
</template>

<style scoped>
.cva {
  display: grid;
  gap: 0.8rem;
  margin: 0;
}
dt {
  font-weight: 600;
}
.facts dt {
  font-weight: 400;
}
dt span {
  color: var(--accent);
}
dd {
  margin: 0;
}
.notes {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
