<script setup lang="ts">
// core/widgets/hanko_loader.dart — selo Hanko "sendo pintado" (1700ms, tinta 0-85% easeInOutCubic,
// pulso de carimbo 1.0 -> 1.04 -> 1.0 no fim). Variantes: normal 210x42, compact 160x30, mini (quadrado).
import { computed } from 'vue';
import { t } from '@/core/i18n';
const props = defineProps<{ label?: string; kanji?: string; compact?: boolean; mini?: boolean; size?: number }>();
const text = computed(() => { const l = (props.label ?? t('loader.default')).toUpperCase(); return l.endsWith('.') ? l : `${l}.`; });
const kanji = computed(() => props.kanji ?? (props.mini ? '中' : '読込中'));
const w = computed(() => (props.mini ? props.size ?? 20 : props.compact ? 160 : 210));
const h = computed(() => (props.mini ? props.size ?? 20 : props.compact ? 30 : 42));
const font = computed(() => (props.compact ? 9.5 : 11.5));
const kanjiFont = computed(() => (props.mini ? w.value * 0.55 : props.compact ? 8.5 : 10.5));
</script>

<template>
  <div class="hanko-loader" :class="{ mini }">
    <div class="seal" :style="{ width: `${w}px`, height: `${h}px`, borderRadius: mini ? '3px' : '4px' }">
      <div v-if="!mini" class="grid" />
      <!-- Camada de baixo: texto apagado -->
      <div class="row" :style="{ padding: mini ? 0 : `0 ${compact ? 8 : 10}px` }">
        <span v-if="!mini" class="lbl" :style="{ fontSize: `${font}px` }">{{ text }}</span>
        <span class="kanji" :class="{ boxed: !mini }" :style="{ fontSize: `${kanjiFont}px` }">{{ kanji }}</span>
      </div>
      <!-- Tinta: largura animada; o conteudo interno tem a largura total para o texto "pintado" coincidir -->
      <div class="ink">
        <div class="row lit" :style="{ width: `${w}px`, padding: mini ? 0 : `0 ${compact ? 8 : 10}px` }">
          <span v-if="!mini" class="lbl" :style="{ fontSize: `${font}px` }">{{ text }}</span>
          <span class="kanji" :class="{ boxed: !mini }" :style="{ fontSize: `${kanjiFont}px` }">{{ kanji }}</span>
        </div>
      </div>
    </div>
    <p v-if="!mini && !compact" class="engine">+ + + [ PANDA STREAM ENGINE ] + + +</p>
  </div>
</template>

<style scoped>
.hanko-loader { display: inline-flex; flex-direction: column; align-items: center; animation: stamp 1.7s linear infinite; }
.seal { position: relative; overflow: hidden; background: rgba(var(--surface-card-rgb), 0.9); border: 1.2px solid rgba(var(--accent-primary-rgb), 0.6); animation: glow 1.7s linear infinite; }
.mini .seal { border: 1px solid rgba(var(--accent-primary-rgb), 0.7); }
.grid { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background-image: repeating-linear-gradient(90deg, rgba(var(--accent-primary-rgb), 0.05) 0, rgba(var(--accent-primary-rgb), 0.05) 0.5px, transparent 0.5px, transparent 8px); }
.row { position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: space-between; }
.mini .row { justify-content: center; }
.lbl { flex: 1; min-width: 0; margin-right: 4px; font-family: var(--font-mono); font-weight: 700; letter-spacing: 1px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kanji { font-family: var(--font-mono); font-weight: 700; line-height: 1; color: var(--text-muted); }
.kanji.boxed { padding: 1px 4px; border: 0.8px solid rgba(var(--text-muted-rgb), 0.3); border-radius: 2px; font-weight: 600; }
.ink { position: absolute; top: 0; left: 0; bottom: 0; width: 0; overflow: hidden; background: linear-gradient(90deg, rgba(var(--accent-primary-rgb), 0.85), var(--accent-primary)); animation: fill 1.7s linear infinite; }
/* Pincel brilhante na ponta da tinta */
.ink::after { content: ''; position: absolute; top: 0; right: 0; bottom: 0; width: 4px; background: rgba(255, 255, 255, 0.9); box-shadow: 0 0 6px 1px rgba(255, 255, 255, 0.8); animation: brush 1.7s linear infinite; }
.mini .ink::after { width: 2px; box-shadow: none; }
.lit { right: auto; }
.lit .lbl, .lit .kanji { color: #fff; font-weight: 900; }
.lit .lbl { text-shadow: 0 0 4px rgba(0, 0, 0, 0.5); }
.lit .kanji.boxed { background: rgba(255, 255, 255, 0.2); border-color: #fff; }
.engine { margin-top: 6px; font: 500 8.5px var(--font-mono); letter-spacing: 1.5px; color: rgba(var(--accent-primary-rgb), 0.7); white-space: nowrap; }

/* easeInOutCubic aproximado por paradas; 85% = fim do Interval(0, 0.85) */
@keyframes fill {
  0% { width: 0; animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1); }
  85% { width: 100%; }
  100% { width: 100%; }
}
@keyframes brush { 0%, 2% { opacity: 0; } 4%, 82% { opacity: 1; } 84%, 100% { opacity: 0; } }
@keyframes stamp {
  0%, 85% { transform: scale(1); }
  92% { transform: scale(1.04); animation-timing-function: ease-in; }
  100% { transform: scale(1); }
}
@keyframes glow {
  0% { box-shadow: 0 0 0 1px rgba(var(--accent-primary-rgb), 0); animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1); }
  85%, 100% { box-shadow: 0 0 12px 1px rgba(var(--accent-primary-rgb), 0.15); }
}
</style>
