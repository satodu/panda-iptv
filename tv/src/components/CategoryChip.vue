<script setup lang="ts">
// core/widgets/focusable_category_chip.dart
defineProps<{ label: string; selected?: boolean; autofocus?: boolean }>();
defineEmits<{ (e: 'press'): void }>();
</script>
<template>
  <button class="chip" :class="{ selected }" data-focusable :data-autofocus="autofocus ? '' : undefined" @click="$emit('press')">{{ label }}</button>
</template>
<style scoped>
.chip {
  padding: 6px 14px; border-radius: 8px; border: 1px solid var(--border-hairline); background: var(--surface-card);
  font: 500 11px/1.2 var(--font-mono); letter-spacing: 0.2px; color: var(--text-primary); white-space: nowrap;
  transition: transform 0.15s, background 0.15s, border-color 0.15s;
}
.selected { background: var(--accent-primary); border-color: var(--accent-primary); color: #fff; }
.chip:hover { transform: scale(1.02); }
.chip:focus { transform: scale(1.05); background: var(--surface-hover); border: 2px solid var(--accent-cyan); color: var(--accent-cyan); box-shadow: 0 2px 10px rgba(0, 210, 255, 0.45); }
.selected:focus { background: var(--accent-primary); color: #fff; }
</style>
