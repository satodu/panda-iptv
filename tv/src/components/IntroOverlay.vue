<script setup lang="ts">
// Abertura de 2s na primeira visita (assets/videos, mesmo arquivo do app Flutter).
// Qualquer tecla/clique/Voltar pula; erro ou demora de 5s segue para o app. So MP4/H.264: toca em TV antiga.
import { onBeforeUnmount, onMounted, ref } from 'vue';
import horizontal from '@videos/intro_horizontal.mp4?url';
import vertical from '@videos/intro_vertical.mp4?url';
import posterH from '@videos/intro_final_horizontal.png?url';
import posterV from '@videos/intro_final_vertical.png?url';

const KEY = 'panda_intro_seen_v1';
const visible = ref(false);
const landscape = window.innerWidth >= window.innerHeight;
const src = landscape ? horizontal : vertical;
const poster = landscape ? posterH : posterV;
const video = ref<HTMLVideoElement | null>(null);
let safety: ReturnType<typeof setTimeout> | undefined;

function seen(): boolean { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } }
function finish() {
  if (!visible.value) return;
  visible.value = false;
  window.removeEventListener('keydown', onKey, true);
  if (safety) clearTimeout(safety);
}
// Captura antes do spatialNav: a tecla que pula nao move o foco do app
function onKey(e: KeyboardEvent) { e.preventDefault(); e.stopImmediatePropagation(); finish(); }

onMounted(() => {
  if (seen()) return;
  try { localStorage.setItem(KEY, '1'); } catch { /* noop */ }
  visible.value = true;
  window.addEventListener('keydown', onKey, true);
  safety = setTimeout(finish, 5000);
  video.value?.play().catch(finish);
});
onBeforeUnmount(() => { window.removeEventListener('keydown', onKey, true); if (safety) clearTimeout(safety); });
</script>

<template>
  <transition name="intro">
    <div v-if="visible" class="intro" :style="{ backgroundImage: `url(${poster})` }" @click="finish">
      <video ref="video" :src="src" :poster="poster" muted autoplay playsinline @ended="finish" @error="finish" />
    </div>
  </transition>
</template>

<style scoped>
.intro { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 100; background-color: var(--canvas); background-size: cover; background-position: center; }
.intro video { width: 100%; height: 100%; object-fit: cover; }
.intro-leave-active { transition: opacity 0.3s ease-in; }
.intro-leave-to { opacity: 0; }
</style>
