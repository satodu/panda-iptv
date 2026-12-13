<script setup lang="ts">
// core/widgets/brutalist_entrance.dart — fade + slide em cascata (35ms por indice, max 450ms)
const props = defineProps<{ index?: number }>();
const delay = Math.min((props.index ?? 0) * 35, 450);
</script>
<template><div class="ent" :style="{ animationDelay: `${delay}ms` }"><slot /></div></template>
<style scoped>.ent { opacity: 0; animation: entrance 0.32s var(--ease) forwards; }</style>
