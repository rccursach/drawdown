<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{ errors: readonly string[] }>()
const { t } = useI18n()
</script>

<template>
  <div role="alert">
    <ul v-if="errors.length" class="errors">
      <li v-for="error in errors" :key="error">{{ t(error) }}</li>
    </ul>
  </div>
</template>

<style scoped>
.errors {
  margin: 0 0 0.75rem;
  padding: 0.75rem 1rem 0.75rem 2rem;
  border: 1px solid var(--danger);
  border-radius: var(--radius);
}
</style>
