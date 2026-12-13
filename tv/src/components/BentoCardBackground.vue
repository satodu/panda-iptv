<script setup lang="ts">
// core/widgets/bento_card_background.dart — gradiente radial, dot matrix, aneis, kanji, tag tecnica
import { computed } from 'vue';
const props = defineProps<{ tone: string; watermarkKanji?: string; technicalTag?: string; watermarkIcon?: string }>();
const a = (pct: number) => `rgba(var(--${props.tone}-rgb), ${pct / 100})`;
const radial = computed(() => `radial-gradient(circle at 115% 115%, ${a(13)} 0%, ${a(4)} 45%, transparent 100%)`);
const dots = computed(() => ({
  backgroundImage: `radial-gradient(circle, ${a(4.5)} 0.8px, transparent 1.2px)`,
  backgroundSize: '18px 18px', backgroundPosition: '0 8px',
}));
</script>
<template>
  <div class="bg" aria-hidden="true">
    <div class="fill" :style="{ background: radial }" />
    <div class="fill dots" :style="dots" />
    <svg class="rings" viewBox="0 0 240 240" width="240" height="240">
      <circle cx="130" cy="130" r="70" fill="none" :stroke="a(4)" />
      <circle cx="130" cy="130" r="120" fill="none" :stroke="a(4)" />
    </svg>
    <i class="cross h" :style="{ background: a(8) }" /><i class="cross v" :style="{ background: a(8) }" />
    <span v-if="watermarkKanji" class="kanji" :style="{ color: a(5.5) }">{{ watermarkKanji }}</span>
    <svg v-else-if="watermarkIcon" class="wicon" viewBox="0 0 24 24" width="96" height="96" :style="{ fill: a(4.5) }"><path :d="watermarkIcon" /></svg>
    <span v-if="technicalTag" class="tag" :style="{ color: a(22) }">{{ technicalTag }}</span>
  </div>
</template>
<style scoped>
.bg { position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; overflow: hidden; }
.fill { position: absolute; top: 0; left: 0; right: 0; bottom: 0; }
.dots { left: 35%; }
.rings { position: absolute; right: -130px; bottom: -130px; }
.cross { position: absolute; right: 20px; top: 24px; }
.cross.h { width: 8px; height: 1px; transform: translate(0, 0); }
.cross.v { width: 1px; height: 8px; right: 23.5px; top: 20.5px; }
.kanji { position: absolute; right: -10px; bottom: -20px; font: 900 108px/1 var(--font-jp); letter-spacing: -6px; }
.wicon { position: absolute; right: -10px; bottom: -15px; }
.tag { position: absolute; right: 12px; bottom: 8px; font: 500 9px/1 var(--font-mono); letter-spacing: 1.1px; white-space: nowrap; }
</style>
