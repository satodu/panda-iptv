<script setup lang="ts">
// Barra superior das telas internas: voltar + titulo + (slot de badge/acoes) + cruzes
import { useRouter } from 'vue-router';
import { mdiArrowLeft } from '@mdi/js';
import TechCrosses from './TechCrosses.vue';
import TopBarIconButton from './TopBarIconButton.vue';
defineProps<{ title: string }>();
const nav = useRouter();
const back = () => { nav.back(); };
</script>
<template>
  <header class="sh">
    <TopBarIconButton :icon="mdiArrowLeft" title="Voltar" @press="back" />
    <span class="t-title ttl">{{ title }}</span>
    <slot name="badge" />
    <span class="sp" />
    <slot />
    <TechCrosses :count="3" :opacity="0.2" />
  </header>
</template>
<style scoped>
.sh { display: flex; align-items: center; padding: 12px 16px; border-bottom: 1px solid var(--border-hairline); background: var(--canvas); }
.ttl { margin-left: 8px; font-size: 14px; }
.sp { flex: 1; }
</style>
