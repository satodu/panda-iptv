<script setup lang="ts">
// core/widgets/app_toast.dart: topo, entra deslizando de cima (260ms easeOutCubic) com fade; icone + cruzes.
import { mdiInformationOutline } from '@mdi/js';
import { toast } from '@/core/toast';
import AppIcon from './AppIcon.vue';
import TechCrosses from './TechCrosses.vue';
</script>
<template>
  <div class="toast-host">
    <transition name="toast">
      <div v-if="toast" :key="toast.id" class="toast">
        <AppIcon :path="mdiInformationOutline" :size="20" color="var(--accent-primary)" />
        <span class="msg">{{ toast.text }}</span>
        <TechCrosses :count="3" :opacity="0.25" :spacing="4" />
      </div>
    </transition>
  </div>
</template>
<style scoped>
.toast-host { position: fixed; top: 16px; left: 20px; right: 20px; z-index: 50; display: flex; justify-content: center; pointer-events: none; }
.toast { display: flex; align-items: center; max-width: 480px; padding: 12px 16px; border-radius: 10px; background: var(--surface-card); border: 1.2px solid var(--accent-primary); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.6), 0 2px 10px rgba(var(--accent-primary-rgb), 0.12); }
.msg { margin: 0 14px 0 12px; font-size: 12.5px; font-weight: 600; color: var(--text-primary); }
.toast-enter-active { transition: opacity 0.26s ease-out, transform 0.26s var(--ease); }
.toast-leave-active { position: absolute; transition: opacity 0.2s ease-in, transform 0.2s ease-in; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(-60%); }
</style>
