<script setup lang="ts">
// Menu lateral (prototipo, so no tv/): recolhido mostra icones; abre quando o foco entra.
import { useRoute, useRouter } from 'vue-router';
import { mdiHomeOutline, mdiTelevisionPlay, mdiMovieOpen, mdiMultimedia, mdiStar, mdiHistory, mdiCogOutline } from '@mdi/js';
import { t } from '@/core/i18n';
import { focusFirst } from '@/core/spatialNav';
import AppIcon from './AppIcon.vue';

const route = useRoute();
const router = useRouter();
const items = [
  { to: '/dashboard', key: 'nav.home', icon: mdiHomeOutline },
  { to: '/live', key: 'live.title', icon: mdiTelevisionPlay },
  { to: '/vod', key: 'vod.title', icon: mdiMovieOpen },
  { to: '/series', key: 'series.title', icon: mdiMultimedia },
  { to: '/favorites', key: 'nav.favorites', icon: mdiStar },
  { to: '/history', key: 'history.title', icon: mdiHistory },
  { to: '/settings', key: 'settings.title', icon: mdiCogOutline },
];

function go(to: string) {
  // Solta o foco para o menu fechar; a tela nova foca o proprio conteudo.
  (document.activeElement as HTMLElement | null)?.blur();
  if (to === route.path) focusFirst();
  else router.replace(to);
}
</script>

<template>
  <nav class="side" data-side-menu>
    <div class="brand">
      <img src="/logo.png" width="28" height="28" class="logo" alt="" />
      <span class="t-title label name">PANDA IPTV.</span>
    </div>
    <button v-for="(it, i) in items" :key="it.to" class="item" :class="{ cur: route.path === it.to }"
      :aria-current="route.path === it.to ? 'page' : undefined" data-focusable @click="go(it.to)">
      <AppIcon :path="it.icon" :size="22" />
      <span class="t-title label" :style="{ transitionDelay: `${i * 18}ms` }">{{ t(it.key) }}</span>
    </button>
  </nav>
</template>

<style scoped>
.side { position: absolute; top: 0; bottom: 0; left: 0; z-index: 20; width: 64px; display: flex; flex-direction: column; justify-content: center; padding: 0 10px; overflow: hidden; background: var(--surface-card); border-right: 1px solid var(--border-hairline); transition: width 0.26s var(--ease), box-shadow 0.26s var(--ease); }
.side:focus-within, .side:hover { width: 232px; box-shadow: 16px 0 40px rgba(0, 0, 0, 0.65); }
.brand { position: absolute; top: 16px; left: 18px; display: flex; align-items: center; white-space: nowrap; }
.logo { flex: none; border-radius: 6px; }
.name { color: var(--text-primary); }
.item { display: flex; flex: none; align-items: center; width: 100%; height: 44px; margin: 3px 0; padding: 0 10px; border: 1.5px solid transparent; border-radius: 8px; color: var(--text-muted); white-space: nowrap; overflow: hidden; transition: background 0.18s, color 0.18s, border-color 0.18s; }
.item.cur { color: var(--accent-primary); background: rgba(var(--accent-primary-rgb), 0.14); }
.item:focus { color: var(--accent-cyan); border-color: var(--accent-cyan); background: var(--surface-hover); box-shadow: 0 2px 10px rgba(0, 210, 255, 0.45); }
.label { margin-left: 14px; font-size: 13px; opacity: 0; transform: translateX(-10px); transition: opacity 0.2s var(--ease), transform 0.26s var(--ease); }
.side:focus-within .label, .side:hover .label { opacity: 1; transform: translateX(0); }
</style>
