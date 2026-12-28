<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'

defineProps<{ title: string }>()
const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const dialog = ref<HTMLDialogElement>()
const titleId = useId()

watch(open, async (isOpen) => {
  await nextTick()
  if (isOpen) dialog.value?.showModal()
  else dialog.value?.close()
})
</script>

<template>
  <!-- Teleported, so that a dialog inside a form never submits it. -->
  <Teleport to="body">
    <dialog ref="dialog" :aria-labelledby="titleId" @close="open = false" @click.self="open = false">
      <div v-if="open" class="content">
        <header>
          <h2 :id="titleId">{{ title }}</h2>
          <button type="button" class="icon" :aria-label="t('common.close')" @click="open = false">✕</button>
        </header>
        <slot />
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
dialog {
  width: min(32rem, 100%);
  max-width: 100%;
  max-height: 85dvh;
  margin: auto auto 0;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 1rem 1rem 0 0;
  background: var(--surface);
  color: var(--text);
}
dialog::backdrop {
  background: rgb(0 0 0 / 60%);
}
.content {
  display: grid;
  gap: 1rem;
  padding: 1rem;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
h2 {
  margin: 0;
  overflow-wrap: anywhere;
}
@media (min-width: 48rem) {
  dialog {
    margin: auto;
    border-radius: 1rem;
  }
}
/* Fills what the keyboard leaves free. See keyboard.ts. */
:root[data-keyboard] dialog {
  top: var(--view-top);
  bottom: auto;
  max-height: var(--view-height);
  margin: 0 auto;
  border-radius: 0 0 1rem 1rem;
}
</style>
