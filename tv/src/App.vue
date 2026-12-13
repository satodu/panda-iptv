<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import SideMenu from '@/components/SideMenu.vue';
import AppToast from '@/components/AppToast.vue';
import IntroOverlay from '@/components/IntroOverlay.vue';

// Menu lateral nas telas de navegacao; some no login, no player e nos detalhes.
const MENU_ROUTES = ['/dashboard', '/live', '/vod', '/series', '/favorites', '/history', '/settings'];
const route = useRoute();
const hasMenu = computed(() => MENU_ROUTES.indexOf(route.path) >= 0);
</script>
<!-- key: /vod/1 -> /vod/2 (similares) remonta a tela em vez de reaproveitar.
     Transicao curta (fade + subida, mesma curva do BrutalistEntrance) para nao pesar em TVs antigas. -->
<template>
  <div class="shell" :class="{ 'has-menu': hasMenu }">
    <router-view v-slot="{ Component, route: r }">
      <transition name="page" mode="out-in"><component :is="Component" :key="r.fullPath" /></transition>
    </router-view>
    <!-- Depois do conteudo no DOM: focusFirst() continua caindo na tela, nao no menu -->
    <SideMenu v-if="hasMenu" />
  </div>
  <AppToast />
  <IntroOverlay />
</template>
<style>
.shell { position: relative; width: 100%; height: 100%; }
.shell.has-menu { box-sizing: border-box; padding-left: 64px; }
.page-enter-active { transition: opacity 0.22s var(--ease), transform 0.22s var(--ease); }
.page-leave-active { transition: opacity 0.12s ease-in; }
.page-enter-from { opacity: 0; transform: translateY(12px); }
.page-leave-to { opacity: 0; }
</style>
