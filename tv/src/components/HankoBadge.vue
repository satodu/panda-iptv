<script setup lang="ts">
// core/widgets/hanko_badge.dart — cores sao NOMES de token ('accent-cyan'), nao valores
import { computed } from 'vue';
const props = defineProps<{ text: string; tone?: string; textTone?: string; isLive?: boolean }>();
const tone = computed(() => (props.isLive ? 'status-live' : props.tone ?? 'accent-primary'));
const textTone = computed(() => (props.isLive ? 'status-live' : props.textTone ?? 'text-primary'));
</script>
<template>
  <span
    class="hanko"
    :style="{
      color: `var(--${textTone})`,
      borderColor: `rgba(var(--${tone}-rgb), 0.6)`,
      background: `rgba(var(--${tone}-rgb), 0.08)`,
    }"
  >
    <i v-if="isLive" class="dot" />{{ text.toUpperCase() }}
  </span>
</template>
<style scoped>
.hanko { display: inline-flex; align-items: center; vertical-align: middle; padding: 3px 8px; border-radius: 4px; border: 1px solid; font: 700 10px/14px var(--font-mono); letter-spacing: 0.2px; white-space: nowrap; }
.dot { width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: var(--status-live); box-shadow: 0 0 6px 1px var(--status-live); animation: pulse 1.4s ease-in-out infinite alternate; }
</style>
