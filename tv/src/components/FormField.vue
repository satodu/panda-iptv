<script setup lang="ts">
// _buildInputField do login_screen.dart: rotulo mono + campo canvas com icone; foco ciano + "[ OK: DIGITAR ]"
import { ref } from 'vue';
import AppIcon from './AppIcon.vue';
const model = defineModel<string>({ required: true });
defineProps<{ label: string; icon: string; placeholder?: string; type?: string }>();
const focused = ref(false);
</script>
<template>
  <label class="ff" :class="{ on: focused }">
    <span class="row">
      <span class="lab">{{ label }}:</span>
      <span v-if="focused" class="ok">[ OK: DIGITAR ]</span>
    </span>
    <span class="box">
      <AppIcon :path="icon" :size="16" />
      <input v-model="model" data-focusable :type="type ?? 'text'" :placeholder="placeholder" autocapitalize="off" autocomplete="off" @focus="focused = true" @blur="focused = false" />
    </span>
  </label>
</template>
<style scoped>
.ff { display: block; }
.row { display: flex; justify-content: space-between; }
.lab, .ok { font: 400 10px/1.2 var(--font-mono); color: var(--text-primary); }
.on .lab { font-weight: 700; color: var(--accent-cyan); }
.ok { font-size: 9px; font-weight: 700; color: var(--accent-cyan); }
.box { display: flex; align-items: center; margin-top: 4px; padding: 12px 10px; background: var(--canvas); border: 1px solid var(--border-hairline); border-radius: 8px; color: var(--text-muted); transition: all 0.15s; }
.on .box { background: var(--surface-hover); border: 2px solid var(--accent-cyan); padding: 11px 9px; color: var(--accent-cyan); }
input { flex: 1; min-width: 0; margin-left: 8px; background: none; border: 0; outline: none; font: 500 12px/1.2 var(--font-mono); letter-spacing: 0.2px; color: var(--text-primary); }
input::placeholder { color: rgba(126, 135, 144, 0.5); }
</style>
