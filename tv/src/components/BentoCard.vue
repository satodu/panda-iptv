<script setup lang="ts">
// core/widgets/bento_card.dart — foco: scale 1.035, translateY -4, borda 2px azul, glow azul+ciano
defineProps<{ padding?: string; radius?: number; selected?: boolean; interactive?: boolean }>();
defineEmits<{ (e: 'press'): void }>();
</script>
<template>
  <div
    class="bento"
    :class="{ selected, interactive: interactive !== false }"
    :style="{ borderRadius: `${radius ?? 14}px` }"
    :data-focusable="interactive === false ? undefined : ''"
    :tabindex="interactive === false ? undefined : 0"
    @click="$emit('press')"
  >
    <slot name="background" />
    <div class="content" :style="{ padding: padding ?? '20px' }"><slot /></div>
  </div>
</template>
<style scoped>
.bento {
  position: relative; overflow: hidden; background: var(--surface-card);
  border: 1px solid var(--border-hairline);
  transition: transform 0.2s var(--ease), background 0.2s var(--ease), border-color 0.2s var(--ease), box-shadow 0.2s var(--ease);
}
.interactive { cursor: pointer; }
.interactive:hover { background: var(--surface-hover); border-color: var(--border-active); transform: translateY(-2.5px) scale(1.015); box-shadow: 0 4px 16px rgba(10, 132, 255, 0.15); }
.selected { background: var(--surface-hover); border-color: var(--border-active); }
.bento:focus {
  outline: none; background: var(--surface-hover); border: 2px solid var(--accent-primary); margin: -1px;
  transform: translateY(-4px) scale(1.035);
  box-shadow: 0 4px 22px 2px rgba(10, 132, 255, 0.45), 0 2px 10px rgba(0, 210, 255, 0.2);
}
.content { position: relative; height: 100%; }
</style>
