<script setup lang="ts">
import AppToast from '@/components/AppToast.vue';
import IntroOverlay from '@/components/IntroOverlay.vue';
</script>
<!-- key: /vod/1 -> /vod/2 (similares) remonta a tela em vez de reaproveitar.
     Transicao curta (fade + subida, mesma curva do BrutalistEntrance) para nao pesar em TVs antigas. -->
<template>
  <router-view v-slot="{ Component, route }">
    <transition name="page" mode="out-in"><component :is="Component" :key="route.fullPath" /></transition>
  </router-view>
  <AppToast />
  <IntroOverlay />
</template>
<style>
.page-enter-active { transition: opacity 0.22s var(--ease), transform 0.22s var(--ease); }
.page-leave-active { transition: opacity 0.12s ease-in; }
.page-enter-from { opacity: 0; transform: translateY(12px); }
.page-leave-to { opacity: 0; }
</style>
