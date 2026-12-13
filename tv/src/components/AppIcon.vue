<script setup lang="ts">
// Equivalente de Icon(Icons.xxx) do Flutter. Passe o path do @mdi/js.
defineProps<{ path: string; size?: number; color?: string }>();
</script>
<template>
  <!-- display:block evita o espaco de baseline do svg inline, que desalinhava botoes/badges na barra -->
  <svg :width="size ?? 20" :height="size ?? 20" viewBox="0 0 24 24" :style="{ fill: color ?? 'currentColor', flex: 'none', display: 'block' }">
    <path :d="path" />
  </svg>
</template>
