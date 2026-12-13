<script setup lang="ts">
// _FocusableBlock dos detalhes: bloco de texto/poster focavel para o D-Pad rolar a tela ate ele.
</script>
<template><div class="fb" data-focusable tabindex="0"><slot /></div></template>
<style scoped>
.fb { border-radius: 10px; border: 2px solid transparent; transition: border-color 0.15s, box-shadow 0.15s; }
.fb:focus { border-color: var(--accent-primary); box-shadow: 0 0 14px rgba(10, 132, 255, 0.35); }
</style>
