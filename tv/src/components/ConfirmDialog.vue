<script setup lang="ts">
// AlertDialog de confirmacao (padrao do dashboard/historico): Cancelar com autofocus, sem fechar tocando fora.
import { onBeforeUnmount, onMounted } from 'vue';
import { registerModal } from '@/core/modal';
import { focusFirst } from '@/core/spatialNav';
import BrutalistButton from './BrutalistButton.vue';
const props = defineProps<{ title: string; message: string; cancelLabel: string; confirmLabel: string }>();
const emit = defineEmits<{ (e: 'cancel'): void; (e: 'confirm'): void }>();
let unregister = () => {};
const root = { el: null as HTMLElement | null };
onMounted(() => { unregister = registerModal(() => emit('cancel')); focusFirst(root.el ?? document); });
onBeforeUnmount(() => unregister());
void props;
</script>
<template>
  <div class="back" data-modal :ref="(el) => (root.el = el as HTMLElement)">
    <div class="dlg">
      <h2 class="t-section" style="font-size: 16px">{{ title }}</h2>
      <p class="t-mono msg">{{ message }}</p>
      <div class="acts">
        <BrutalistButton :label="cancelLabel" secondary autofocus @press="emit('cancel')" />
        <BrutalistButton :label="confirmLabel" style="margin-left: 8px" @press="emit('confirm')" />
      </div>
    </div>
  </div>
</template>
<style scoped>
.back { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 40; display: flex; align-items: center; justify-content: center; background: rgba(0, 0, 0, 0.6); }
.dlg { width: 420px; padding: 24px; background: var(--surface-card); border: 1.5px solid var(--accent-primary); border-radius: 12px; }
.msg { margin-top: 12px; font-size: 13px; color: var(--text-primary); line-height: 1.4; }
.acts { display: flex; justify-content: flex-end; margin-top: 20px; }
</style>
