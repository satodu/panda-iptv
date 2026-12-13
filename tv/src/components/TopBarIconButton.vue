<script setup lang="ts">
// _FocusableTopBarIconButton do dashboard_screen.dart
import AppIcon from './AppIcon.vue';
defineProps<{ icon: string; title: string; muted?: boolean }>();
defineEmits<{ (e: 'press'): void }>();
</script>
<template>
  <button class="ib" :class="{ muted }" data-focusable :title="title" @click="$emit('press')"><AppIcon :path="icon" :size="20" /></button>
</template>
<style scoped>
.ib { display: flex; align-items: center; justify-content: center; padding: 8px; border-radius: 8px; border: 1.5px solid transparent; color: var(--text-primary); transition: transform 0.15s, background 0.15s; }
.muted { color: var(--text-muted); }
.ib:hover { background: var(--surface-hover); color: var(--accent-primary); transform: scale(1.05); }
.ib:focus { background: var(--surface-hover); border-color: var(--accent-cyan); color: var(--accent-cyan); transform: scale(1.15); box-shadow: 0 2px 8px rgba(0, 210, 255, 0.45); }
</style>
