<script setup lang="ts">
// core/widgets/brutalist_button.dart + AppTypography.formatTitle (CAIXA ALTA + ponto final)
import { computed } from 'vue';
import AppIcon from './AppIcon.vue';
const props = defineProps<{ autofocus?: boolean; label: string; icon?: string; secondary?: boolean; loading?: boolean; height?: number; fontSize?: number; noGlow?: boolean; disabled?: boolean }>();
defineEmits<{ (e: 'press'): void }>();
const text = computed(() => {
  const c = props.label.trim().toUpperCase();
  return c.endsWith('.') ? c : `${c}.`;
});
</script>
<template>
  <button
    class="bb" :class="{ secondary, noglow: noGlow }" data-focusable :data-autofocus="autofocus ? '' : undefined" :disabled="disabled || loading"
    :style="{ height: `${height ?? 48}px`, fontSize: `${fontSize ?? 13}px` }"
    @click="$emit('press')"
  >
    <span v-if="loading" class="spin" />
    <template v-else>
      <AppIcon v-if="icon" :path="icon" :size="(height ?? 48) < 40 ? 15 : 18" :style="{ marginRight: (height ?? 48) < 40 ? '6px' : '8px' }" />
      <span class="lbl">{{ text }}</span>
    </template>
  </button>
</template>
<style scoped>
.bb {
  display: inline-flex; align-items: center; justify-content: center; padding: 0 24px;
  border-radius: 10px; border: 1px solid var(--accent-primary); background: var(--accent-primary); color: #fff;
  font-family: var(--font-mono); font-weight: 700; letter-spacing: 0.2px;
  box-shadow: 0 2px 10px rgba(10, 132, 255, 0.25);
  transition: transform 0.18s var(--ease), background 0.18s, box-shadow 0.18s, border-color 0.18s;
}
.noglow { box-shadow: none; }
.lbl { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bb:hover { background: var(--accent-primary-hi); transform: scale(1.02); box-shadow: 0 2px 16px rgba(10, 132, 255, 0.4); }
.bb:focus { transform: scale(1.04); background: var(--accent-primary-hi); border: 2px solid var(--accent-cyan); box-shadow: 0 3px 18px 1px rgba(10, 132, 255, 0.5), 0 1px 10px rgba(0, 210, 255, 0.3); }
.secondary { background: var(--surface-card); border-color: var(--border-hairline); color: var(--text-primary); box-shadow: none; }
.secondary:hover { background: var(--surface-hover); border-color: var(--border-active); box-shadow: none; }
.secondary:focus { background: var(--surface-hover); color: var(--accent-cyan); }
.bb:disabled { opacity: 0.6; cursor: default; }
.spin { width: 20px; height: 20px; border: 2px solid currentColor; border-top-color: transparent; border-radius: 50%; animation: rot 0.8s linear infinite; }
@keyframes rot { to { transform: rotate(360deg); } }
</style>
