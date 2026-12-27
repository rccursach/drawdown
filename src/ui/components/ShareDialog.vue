<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { Id } from '@/domain/entities'
import { useSave } from '../useSave'
import { useUseCases } from '../useCases'
import BaseDialog from './BaseDialog.vue'
import ErrorList from './ErrorList.vue'

const props = defineProps<{ brewId: Id; title: string }>()
const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const router = useRouter()
const { shareBrew } = useUseCases()
const { errors, run } = useSave()

/** Some chat apps cut links longer than this. */
const LONG_LINK = 2000

const includeBean = ref(true)
const includeTasting = ref(true)
const link = ref('')
const copied = ref(false)
const field = ref<HTMLInputElement>()
const canUseShareSheet = 'share' in navigator

watch([open, includeBean, includeTasting], async ([isOpen, bean, tasting], _old, onCleanup) => {
  if (!isOpen) return
  let outdated = false
  onCleanup(() => (outdated = true))
  copied.value = false
  await run(async () => {
    const data = await shareBrew(props.brewId, { includeBean: bean, includeTasting: tasting })
    if (outdated) return
    link.value = new URL(router.resolve({ name: 'share', params: { data } }).href, location.href).href
  })
})

const copy = async () => {
  errors.value = []
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
  } catch {
    // Blocked or not supported: leave the link selected, ready to copy by hand.
    field.value?.select()
    errors.value = ['share.copyFailed']
  }
}
const openShareSheet = async () => {
  try {
    await navigator.share({ title: props.title, url: link.value })
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) errors.value = ['share.sheetFailed']
  }
}
</script>

<template>
  <BaseDialog v-model:open="open" :title="t('share.title')">
    <div>
      <label class="check">
        <input v-model="includeBean" type="checkbox" />
        <span>{{ t('share.includeBean') }}</span>
      </label>
      <label class="check">
        <input v-model="includeTasting" type="checkbox" />
        <span>{{ t('share.includeTasting') }}</span>
      </label>
    </div>
    <label class="field">
      <span class="label">{{ t('share.link') }}</span>
      <input ref="field" :value="link" type="text" readonly @focus="field?.select()" />
    </label>
    <p v-if="link.length > LONG_LINK" class="warning">{{ t('share.long', { n: link.length }) }}</p>
    <p class="muted">{{ t('share.privacy') }}</p>
    <ErrorList :errors="errors" />
    <div class="actions">
      <button type="button" class="primary" :disabled="!link" @click="copy">{{ t('share.copy') }}</button>
      <button v-if="canUseShareSheet" type="button" :disabled="!link" @click="openShareSheet">
        {{ t('share.sheet') }}
      </button>
    </div>
    <p v-if="copied" role="status">✓ {{ t('share.copied') }}</p>
  </BaseDialog>
</template>

<style scoped>
p {
  margin: 0;
}
</style>
