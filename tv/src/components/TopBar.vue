<script setup lang="ts">
// _buildTopBar do dashboard_screen.dart
import { useRouter } from 'vue-router';
import { mdiHistory, mdiCogOutline, mdiPower } from '@mdi/js';
import { t } from '@/core/i18n';
import { account, clearSession } from '@/core/session';
import TechCrosses from './TechCrosses.vue';
import HankoBadge from './HankoBadge.vue';
import TopBarIconButton from './TopBarIconButton.vue';
const router = useRouter();
function logout() { clearSession(); router.replace('/login'); }
</script>
<template>
  <header class="topbar">
    <img src="/logo.png" width="24" height="24" class="logo" alt="" />
    <span class="t-title">PANDA IPTV.</span>
    <TechCrosses :count="3" :opacity="0.2" style="margin-left: 16px" />
    <span class="sp" />
    <HankoBadge v-if="account" :text="account.username" style="margin-right: 8px" />
    <TopBarIconButton :icon="mdiHistory" :title="t('history.tooltip')" @press="router.push('/history')" />
    <TopBarIconButton :icon="mdiCogOutline" title="Configurações" style="margin-left: 6px" @press="router.push('/settings')" />
    <TopBarIconButton :icon="mdiPower" :title="t('dashboard.logout_tooltip')" muted style="margin-left: 6px" @press="logout" />
  </header>
</template>
<style scoped>
.topbar { display: flex; align-items: center; padding: 14px 24px; background: var(--surface-card); border-bottom: 1px solid var(--border-hairline); }
.logo { border-radius: 6px; margin-right: 8px; object-fit: cover; }
.sp { flex: 1; }
</style>
