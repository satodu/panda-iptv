<script setup lang="ts">
// features/auth/presentation/widgets/login_backdrop.dart — grade 80px, marcas de corte, tag vertical
</script>
<template>
  <div class="bd" aria-hidden="true">
    <i class="c tl" /><i class="c tr" /><i class="c bl" /><i class="c br" />
    <span class="tag">[ BROADCAST // 4K ]</span>
  </div>
</template>
<style scoped>
.bd { position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none;
  background-color: var(--canvas);
  background-image: linear-gradient(rgba(222, 223, 215, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(222, 223, 215, 0.03) 1px, transparent 1px);
  background-size: 80px 80px; }
.c { position: absolute; width: 18px; height: 18px; border: 0 solid rgba(0, 210, 255, 0.35); }
.tl { top: 24px; left: 24px; border-top-width: 1px; border-left-width: 1px; }
.tr { top: 24px; right: 24px; border-top-width: 1px; border-right-width: 1px; }
.bl { bottom: 24px; left: 24px; border-bottom-width: 1px; border-left-width: 1px; }
.br { bottom: 24px; right: 24px; border-bottom-width: 1px; border-right-width: 1px; }
.tag { position: absolute; left: 40px; top: 50%; transform: translateY(-50%) rotate(-90deg); transform-origin: left top; font: 500 10px/1 var(--font-mono); letter-spacing: 3px; color: rgba(0, 210, 255, 0.4); white-space: nowrap; }
</style>
