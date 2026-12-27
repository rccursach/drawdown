<script setup lang="ts">
import { DRIPPER_DOTS } from './dripperDots'

const dots = DRIPPER_DOTS.flatMap((row, y) => [...row].map((state, x) => ({ x, y, state })))
</script>

<template>
  <svg viewBox="0 0 9 9" aria-hidden="true">
    <circle
      v-for="{ x, y, state } in dots"
      :key="`${x} ${y}`"
      :class="{ lit: state === '#', drop: state === 'o' }"
      :cx="x + 0.5"
      :cy="y + 0.5"
      r="0.4"
    />
  </svg>
</template>

<style scoped>
circle {
  fill: var(--unlit);
}
.lit {
  fill: var(--text);
}
.drop {
  fill: var(--led);
}
</style>
