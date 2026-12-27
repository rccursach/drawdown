<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { useGoUp } from '../goUp'

/** A link to a page above this one. See goUp.ts for why it is not a plain RouterLink. */
const props = defineProps<{ to: RouteLocationRaw }>()
const { goUp } = useGoUp()

const follow = (event: MouseEvent) => {
  // Leave "open in a new tab" to the browser.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  void goUp(props.to)
}
</script>

<template>
  <RouterLink v-slot="{ href }" :to="to" custom>
    <a :href="href" @click="follow"><slot /></a>
  </RouterLink>
</template>
