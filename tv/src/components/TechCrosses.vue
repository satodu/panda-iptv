<script setup lang="ts">
// core/widgets/tech_crosses.dart
withDefaults(defineProps<{ count?: number; spacing?: number; opacity?: number }>(), { count: 4, spacing: 8, opacity: 0.25 });
</script>
<template>
  <span class="crosses" :style="{ opacity }">
    <span v-for="i in count" :key="i" :style="{ padding: `0 ${spacing / 2}px` }">+</span>
  </span>
</template>
<style scoped>
.crosses { display: inline-flex; font: 500 11px/1 var(--font-mono); color: var(--text-primary); }
</style>
