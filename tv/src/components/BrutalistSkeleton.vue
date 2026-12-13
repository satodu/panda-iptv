<script setup lang="ts">
// core/widgets/brutalist_skeleton.dart — placeholder pulsante (1400ms ida e volta, card -> hover).
// variant="movie": card de filme (poster + 2 linhas), mesmas medidas do carrossel (125x220).
defineProps<{ width?: string; height?: string; radius?: number; variant?: 'block' | 'movie' }>();
</script>
<template>
  <div class="skel" :class="variant ?? 'block'" :style="{ width: width ?? (variant === 'movie' ? '125px' : '100%'), height: height ?? (variant === 'movie' ? '220px' : '16px'), borderRadius: `${radius ?? 10}px` }">
    <template v-if="variant === 'movie'">
      <div class="poster" :style="{ borderRadius: `${(radius ?? 10) - 1}px ${(radius ?? 10) - 1}px 0 0` }"><i /></div>
      <div class="meta"><b style="width: 75%" /><b style="width: 45%; height: 8px; margin-top: 6px" /></div>
    </template>
  </div>
</template>
<style scoped>
.skel { flex: none; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--border-hairline); animation: skel 1.4s ease-in-out infinite alternate; }
.poster { flex: 1; display: flex; align-items: center; justify-content: center; animation: skel-hi 1.4s ease-in-out infinite alternate; }
.poster i { width: 28px; height: 28px; border-radius: 6px; background: rgba(36, 46, 56, 0.6); }
.meta { padding: 8px; }
.meta b { display: block; height: 10px; border-radius: 3px; background: rgba(36, 46, 56, 0.7); }
@keyframes skel { from { background: var(--surface-card); } to { background: var(--surface-hover); } }
@keyframes skel-hi { from { background: rgba(var(--surface-hover-rgb), 0.45); } to { background: rgba(36, 46, 56, 0.45); } }
</style>
