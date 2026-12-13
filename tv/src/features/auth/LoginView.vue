<script setup lang="ts">
// features/auth/presentation/login_screen.dart (layout paisagem: branding 4 / form 5)
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { mdiDns, mdiAccountOutline, mdiLockOutline, mdiLogin, mdiAlertCircleOutline } from '@mdi/js';
import { t } from '@/core/i18n';
import { AuthError, login } from '@/core/xtream';
import { saveSession } from '@/core/session';
import { focusFirst } from '@/core/spatialNav';
import AppIcon from '@/components/AppIcon.vue';
import BentoCard from '@/components/BentoCard.vue';
import BrutalistButton from '@/components/BrutalistButton.vue';
import FormField from '@/components/FormField.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import TechCrosses from '@/components/TechCrosses.vue';
import LoginBackdrop from './LoginBackdrop.vue';

const router = useRouter();
const server = ref(localStorage.getItem('panda_last_server') ?? 'http://');
const user = ref('');
const pass = ref('');
const remember = ref(true);
const error = ref('');
const loading = ref(false);
const disclaimer = '[ AVISO LEGAL: O PANDA IPTV É EXCLUSIVAMENTE UM REPRODUTOR DE MÍDIA. NÃO HOSPEDA, NÃO FORNECE E NÃO DISTRIBUI NENHUM CONTEÚDO OU LISTA. ]';

onMounted(() => focusFirst());

async function submit() {
  if (!server.value.trim() || !user.value || !pass.value) { error.value = t('auth.empty_fields_error'); return; }
  loading.value = true; error.value = '';
  try {
    const acc = await login(server.value, user.value, pass.value);
    try { localStorage.setItem('panda_last_server', acc.serverUrl); } catch { /* noop */ }
    saveSession(acc, remember.value);
    router.replace('/dashboard');
  } catch (e) {
    error.value = e instanceof AuthError ? t(e.key, e.args) : t('auth.server_connection_error');
  } finally { loading.value = false; }
}
</script>

<template>
  <main class="login">
    <LoginBackdrop />
    <div class="wrap">
      <section class="brand">
        <img src="/logo.png" class="logo" width="64" height="64" alt="" />
        <div class="badge-row"><i class="dot" /><HankoBadge text="XTREAM // V2.0" tone="accent-cyan" /></div>
        <h1 class="t-section name">PANDA IPTV.</h1>
        <p class="t-mono sub">SISTEMA DE TRANSMISSÃO E MÍDIA.</p>
        <TechCrosses :count="5" :spacing="8" />
        <p class="disc">{{ disclaimer }}</p>
      </section>

      <BentoCard class="form" padding="16px 22px" :interactive="false">
        <div class="head"><h2 class="t-section" style="font-size: 14px">{{ t('auth.title') }}</h2><TechCrosses :count="3" :opacity="0.3" /></div>
        <p class="t-mono hint">Insira as credenciais do seu provedor.</p>
        <FormField v-model="server" :label="t('auth.server')" :icon="mdiDns" placeholder="http://dns-do-provedor.xyz:8080" type="url" />
        <FormField v-model="user" :label="t('auth.username')" :icon="mdiAccountOutline" placeholder="Seu usuário" class="mt" />
        <FormField v-model="pass" :label="t('auth.password')" :icon="mdiLockOutline" placeholder="••••••••" type="password" class="mt" @keydown.enter="submit" />
        <div v-if="error" class="err"><AppIcon :path="mdiAlertCircleOutline" :size="16" color="var(--status-error)" /><span>{{ error.toUpperCase() }}</span></div>
        <button class="remember" data-focusable @click="remember = !remember">
          <i class="cb" :class="{ on: remember }">{{ remember ? '✓' : '' }}</i><span>{{ t('auth.remember_me') }}</span>
        </button>
        <BrutalistButton :label="t('auth.login_button')" :icon="mdiLogin" :loading="loading" no-glow style="width: 100%; margin-top: 14px" @press="submit" />
      </BentoCard>
    </div>
  </main>
</template>

<style scoped>
.login { position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
.wrap { position: relative; width: 880px; max-width: 100%; padding: 12px 24px; display: flex; align-items: center; }
.brand { flex: 4; margin-right: 28px; }
.logo { display: block; border-radius: 14px; border: 1px solid var(--border-hairline); object-fit: cover; }
.badge-row { display: flex; align-items: center; margin-top: 12px; }
.dot { width: 8px; height: 8px; margin-right: 8px; border-radius: 50%; background: var(--accent-primary); }
.name { font-size: 22px; margin-top: 10px; }
.sub { font-size: 11px; margin: 4px 0 12px; }
.disc { margin-top: 20px; font: 500 9px/1.3 var(--font-mono); color: rgba(126, 135, 144, 0.55); }
.form { flex: 5; background: rgba(var(--surface-card-rgb), 0.96); }
.head { display: flex; justify-content: space-between; align-items: center; }
.hint { font-size: 10px; margin: 2px 0 14px; }
.mt { margin-top: 10px; }
.err { display: flex; align-items: center; margin-top: 10px; padding: 10px 12px; border-radius: 6px; border: 1.2px solid rgba(var(--status-error-rgb), 0.5); background: rgba(var(--status-error-rgb), 0.12); font: 600 10.5px/1.3 var(--font-mono); color: var(--status-error); }
.err span { margin-left: 10px; }
.remember { display: flex; align-items: center; margin-top: 10px; padding: 4px 6px; border-radius: 6px; border: 1.5px solid transparent; font: 500 10px/1.2 var(--font-mono); color: var(--text-primary); }
.remember:focus { border-color: var(--accent-cyan); background: var(--surface-hover); color: var(--accent-cyan); }
.cb { width: 18px; height: 18px; margin-right: 8px; border-radius: 4px; border: 1.5px solid var(--border-hairline); display: inline-flex; align-items: center; justify-content: center; font-style: normal; font-size: 12px; color: #fff; }
.cb.on { background: var(--accent-primary); border-color: var(--accent-primary); }
</style>
