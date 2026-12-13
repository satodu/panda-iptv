<script setup lang="ts">
// settings_screen.dart: servidor, idioma, sobre, doacao (coluna centralizada de 820dp)
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { mdiSwapHorizontal, mdiContentCopy } from '@mdi/js';
import { locale, setLocale, t, type Locale } from '@/core/i18n';
import { account, clearSession } from '@/core/session';
import { focusFirst } from '@/core/spatialNav';
import { showToast } from '@/core/toast';
import BentoCard from '@/components/BentoCard.vue';
import BrutalistButton from '@/components/BrutalistButton.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import ScreenHeader from '@/components/ScreenHeader.vue';

const nav = useRouter();
const GITHUB = 'https://github.com/satodu/panda-iptv';
const PIX = 'sato.du@gmail.com';
const KOFI = 'https://ko-fi.com/retro_panda';
onMounted(() => focusFirst());

const langs: Array<{ code: Locale; short: string; flag: string; key: string }> = [
  { code: 'pt_BR', short: 'pt', flag: '🇧🇷', key: 'settings.lang_pt' },
  { code: 'en_US', short: 'en', flag: '🇺🇸', key: 'settings.lang_en' },
  { code: 'es_ES', short: 'es', flag: '🇪🇸', key: 'settings.lang_es' },
];
function fmtExp(v?: string) {
  if (!v) return 'ILIMITADO';
  const ts = Number(v);
  if (!Number.isFinite(ts)) return v;
  const d = new Date(ts * 1000);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}
// TVs nao abrem links externos: copiamos o texto (igual ao fallback do Flutter quando launchUrl falha)
function copy(text: string, msg: string) {
  try {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text);
    else { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  } catch { /* noop */ }
  showToast(msg);
}
function changeServer() { clearSession(); nav.replace('/login'); }
</script>

<template>
  <div class="screen">
    <ScreenHeader :title="t('settings.title')"><template #badge><HankoBadge :text="t('settings.badge')" style="margin-left: 10px" /></template></ScreenHeader>
    <main class="body"><div class="col">
      <h2 class="t-section sec">{{ t('settings.server_section') }}</h2>
      <BentoCard :interactive="false" padding="16px">
        <p class="t-mono lab">{{ t('settings.current_server') }}</p>
        <p class="t-mono url">{{ account?.serverUrl }}</p>
        <p class="t-mono kv"><span>{{ t('settings.connected_as') }}: </span><b>{{ account?.username }}</b></p>
        <p class="t-mono kv">// {{ t('settings.expires') }}: <b>{{ fmtExp(account?.expDate) }}</b></p>
        <BrutalistButton autofocus :label="t('settings.change_server')" secondary :icon="mdiSwapHorizontal" style="margin-top: 16px" @press="changeServer" />
      </BentoCard>

      <div class="sec-row"><h2 class="t-section sec">{{ t('settings.language_section') }}</h2><HankoBadge :text="t('settings.language_badge')" tone="accent-cyan" text-tone="accent-cyan" /></div>
      <div class="langs">
        <BentoCard v-for="l in langs" :key="l.code" :selected="locale === l.code" padding="12px 14px" class="lang" @press="setLocale(l.code)">
          <div class="lang-row">
            <span class="flag">{{ l.flag }}</span>
            <div class="lang-txt"><p class="t-mono" :style="{ fontSize: '11px', fontWeight: locale === l.code ? 700 : 500, color: locale === l.code ? 'var(--text-primary)' : 'var(--text-muted)' }">{{ t(l.key) }}</p>
              <p class="t-mono" :style="{ fontSize: '9px', color: locale === l.code ? 'var(--accent-cyan)' : 'var(--text-disabled)' }">{{ l.short.toUpperCase() }}</p></div>
            <HankoBadge v-if="locale === l.code" :text="t('settings.active_tag')" tone="accent-cyan" text-tone="accent-cyan" />
          </div>
        </BentoCard>
      </div>

      <h2 class="t-section sec" style="margin-top: 28px">{{ t('settings.about_section') }}</h2>
      <BentoCard :interactive="false" padding="16px">
        <div class="about"><img src="/logo.png" width="48" height="48" alt="" />
          <div><p class="t-title" style="font-size: 17px">{{ t('settings.app_name') }}</p><p class="t-mono" style="font-size: 11px; margin-top: 2px">{{ t('settings.version') }} {{ appVersion }} // {{ t('settings.platform') }}: SAMSUNG TIZEN / LG WEBOS</p></div></div>
        <BrutalistButton :label="t('settings.github_label')" secondary :icon="mdiContentCopy" style="width: 100%; margin-top: 16px" @press="copy(GITHUB, t('settings.copied_url'))" />
        <p class="t-mono url" style="margin-top: 8px">{{ GITHUB }}</p>
      </BentoCard>

      <h2 class="t-section sec" style="margin-top: 28px">{{ t('settings.donation_section') }}</h2>
      <BentoCard :interactive="false" padding="16px">
        <p class="t-body muted" style="font-size: 13px">{{ t('settings.donation_subtitle') }}</p>
        <p class="t-mono" style="margin-top: 14px; font-size: 10px">CHAVE PIX (E-MAIL):</p><p class="t-mono" style="font-size: 13px; color: var(--text-primary)">{{ PIX }}</p>
        <BrutalistButton :label="t('settings.donation_pix')" :icon="mdiContentCopy" style="width: 100%; margin-top: 12px" @press="copy(PIX, t('settings.pix_copied'))" />
        <BrutalistButton label="Copiar link GitHub Sponsors" secondary :icon="mdiContentCopy" style="width: 100%; margin-top: 10px" @press="copy('https://github.com/sponsors/satodu', t('settings.copied_url'))" />
        <BrutalistButton :label="t('settings.donation_kofi')" secondary :icon="mdiContentCopy" style="width: 100%; margin-top: 10px" @press="copy(KOFI, t('settings.copied_url'))" />
      </BentoCard>
    </div></main>
  </div>
</template>

<script lang="ts">
declare const __APP_VERSION__: string;
export const appVersion = __APP_VERSION__;
</script>

<style scoped>
.screen { width: 100%; height: 100%; display: flex; flex-direction: column; }
.body { flex: 1; overflow-y: auto; padding: 20px 24px; }
.col { max-width: 820px; margin: 0 auto; }
.sec { font-size: 14px; margin-bottom: 10px; }
.sec-row { display: flex; align-items: center; justify-content: space-between; margin: 28px 0 10px; }
.sec-row .sec { margin: 0; }
.lab { font-size: 10px; }
.url { font-size: 12px; color: var(--accent-cyan); margin-top: 6px; word-break: break-all; }
.kv { font-size: 11px; margin-top: 6px; }
.kv b { color: var(--text-primary); font-weight: 500; }
.langs { display: grid; grid-template-columns: repeat(3, 1fr); grid-gap: 12px; }
.lang { height: 0; padding-bottom: 45.4%; } /* 2.2 */
.lang :deep(.content) { position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; align-items: center; }
.lang-row { display: flex; align-items: center; width: 100%; }
.flag { font-size: 18px; margin-right: 8px; }
.lang-txt { flex: 1; min-width: 0; }
.about { display: flex; align-items: center; }
.about img { border-radius: 10px; margin-right: 14px; object-fit: cover; }
</style>
