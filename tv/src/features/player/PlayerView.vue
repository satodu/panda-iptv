<script setup lang="ts">
// video_player_screen.dart: live HLS + VOD/series com retomada, OSD focavel, episodios, zapping,
// contagem para o proximo episodio, volume/mudo, ajuste de tela, visto automatico (90%) e guia EPG no ao vivo.
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Hls from 'hls.js';
import {
  mdiAlertCircleOutline, mdiArrowLeft, mdiAspectRatio, mdiCheckCircle, mdiCheckCircleOutline, mdiFastForward10, mdiMovieOutline, mdiPause, mdiPlay,
  mdiPlaylistPlay, mdiReload, mdiRewind10, mdiSkipNext, mdiSkipPrevious, mdiTelevisionClassic, mdiVolumeHigh, mdiVolumeMinus, mdiVolumeOff, mdiVolumePlus,
} from '@mdi/js';
import { t } from '@/core/i18n';
import { account } from '@/core/session';
import { epgIsNow, epgProgress, epgTime, getShortEpg, liveStreamUrl, type EpgItem, type LiveStream } from '@/core/xtream';
import { getLiveCatalog } from '@/core/catalog';
import { liveQueue, playback, type PlaylistItem } from '@/core/playback';
import { isWatched, recordChannelWatched, saveProgress, toggleWatched, watched } from '@/core/storage';
import AppIcon from '@/components/AppIcon.vue';
import BrutalistButton from '@/components/BrutalistButton.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import HankoLoader from '@/components/HankoLoader.vue';
import LiveEpgPanel from './LiveEpgPanel.vue';
import TechCrosses from '@/components/TechCrosses.vue';

const route = useRoute();
const router = useRouter();
const req = route.path === '/watch' ? playback.value : null;
const isLive = !req;

const video = ref<HTMLVideoElement | null>(null);
const error = ref(false);
const started = ref(false);
const buffering = ref(false);
const paused = ref(false);
const pos = ref(0);
const dur = ref(0);
const osd = ref(false); // wake() no mount revela e foca o play
const hud = ref('');
const panel = ref<'episodes' | 'channels' | null>(null);
const countdown = ref(0);
const fit = ref<'contain' | 'cover' | 'fill'>('contain');
const volume = ref(readVolume());
const muted = ref(false);

// Estado do item atual (muda ao trocar episodio ou canal sem desmontar a tela)
const index = ref(req?.index ?? 0);
const liveId = ref(Number(route.params.id));
const liveName = ref(String(route.query.name ?? ''));
const playlist: PlaylistItem[] = req?.playlist?.length ? req.playlist : req ? [{ url: req.url, title: req.title, subtitle: req.subtitle, mediaId: req.mediaId }] : [];
const current = computed(() => playlist[index.value]);
// Zapping: lista da tela Ao Vivo; vindo do Hub/Favoritos usa o catalogo completo
const allChannels = ref<LiveStream[]>([]);
const channels = computed<LiveStream[]>(() => (liveQueue.value.length ? liveQueue.value : allChannels.value));
const nowEpg = ref<EpgItem | null>(null);
const liveIndex = computed(() => channels.value.findIndex((c) => c.id === liveId.value));

const title = computed(() => (isLive ? liveName.value : current.value?.title ?? ''));
const subtitle = computed(() => (isLive ? '' : current.value?.subtitle ?? ''));
const hasNext = computed(() => !isLive && index.value < playlist.length - 1);
const hasPrev = computed(() => !isLive && index.value > 0);
const seen = computed(() => !!current.value && watched.value.includes(current.value.mediaId));
const fitLabel = computed(() => t(`player.fit_${fit.value}`));

let hls: Hls | null = null;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
let hudTimer: ReturnType<typeof setTimeout> | undefined;
let saveTimer: ReturnType<typeof setInterval> | undefined;
let countTimer: ReturnType<typeof setInterval> | undefined;
let resumeMs = req?.positionMs ?? 0;
let countdownDone = false;
let disposed = false;

const fmt = (s: number) => { const x = Math.max(0, Math.floor(s || 0)); const h = Math.floor(x / 3600); const m = Math.floor((x % 3600) / 60); const ss = x % 60; return `${h ? h + ':' : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(ss).padStart(2, '0')}`; };

function readVolume() { try { const v = parseFloat(localStorage.getItem('panda_volume') ?? ''); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1; } catch { return 1; } }
function storeVolume(v: number) { try { localStorage.setItem('panda_volume', String(v)); } catch { /* noop */ } }

function showHud(text: string) { hud.value = text; if (hudTimer) clearTimeout(hudTimer); hudTimer = setTimeout(() => { hud.value = ''; }, 1600); }

// ---------- OSD ----------
function wake() {
  const wasHidden = !osd.value;
  osd.value = true;
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { if (!paused.value && !panel.value) osd.value = false; }, 4500);
  if (wasHidden) nextTick(() => document.querySelector<HTMLElement>('.player [data-play]')?.focus());
}
function hideOsd() { osd.value = false; if (hideTimer) clearTimeout(hideTimer); (document.activeElement as HTMLElement | null)?.blur(); }

// ---------- Fonte ----------
// Para tudo de verdade: pausa, solta o src e destroi o hls. Sem isso o <video> continua tocando o audio.
function teardown() {
  hls?.destroy(); hls = null;
  const el = video.value;
  if (!el) return;
  try { el.pause(); el.removeAttribute('src'); el.load(); } catch { /* noop */ }
}

function load(src: string, startMs = 0) {
  const el = video.value;
  if (!el) return;
  teardown();
  error.value = false; started.value = false; buffering.value = true; pos.value = 0; dur.value = 0;
  resumeMs = startMs; countdownDone = false; cancelCountdown();
  el.volume = volume.value; el.muted = muted.value;
  if (/\.m3u8(\?|$)/i.test(src) && Hls.isSupported()) {
    hls = new Hls();
    hls.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) error.value = true; });
    hls.loadSource(src); hls.attachMedia(el);
  } else {
    el.src = src; // mp4/mkv/ts e HLS nativo (webOS/Tizen)
  }
  el.play().catch(() => {});
}

const currentSrc = () => (isLive ? (account.value ? liveStreamUrl(account.value, liveId.value) : '') : current.value?.url ?? '');
function retry() { load(currentSrc(), Math.floor((video.value?.currentTime || resumeMs / 1000) * 1000)); }

// ---------- Controles ----------
function toggle() { const el = video.value; if (!el) return; if (el.paused) el.play().catch(() => {}); else el.pause(); wake(); }
function seek(delta: number) {
  const el = video.value;
  if (!el || isLive || !el.duration) return;
  el.currentTime = Math.max(0, Math.min(el.duration - 1, el.currentTime + delta));
  pos.value = el.currentTime;
  showHud(`${delta > 0 ? '+' : ''}${delta}S  [ ${fmt(el.currentTime)} ]`);
  wake();
}
function setVolume(v: number) {
  const el = video.value;
  volume.value = Math.round(Math.min(1, Math.max(0, v)) * 20) / 20;
  muted.value = volume.value === 0;
  if (el) { el.volume = volume.value; el.muted = muted.value; }
  storeVolume(volume.value);
  showHud(t('player.volume', { v: Math.round(volume.value * 100) }));
}
function toggleMute() {
  muted.value = !muted.value;
  if (video.value) video.value.muted = muted.value;
  if (!muted.value && volume.value === 0) setVolume(0.5);
  showHud(t(muted.value ? 'player.muted' : 'player.unmuted'));
}
function cycleFit() { fit.value = fit.value === 'contain' ? 'cover' : fit.value === 'cover' ? 'fill' : 'contain'; showHud(fitLabel.value); }
function toggleSeen() { if (!current.value) return; showHud(t(toggleWatched(current.value.mediaId) ? 'player.watched_on' : 'player.watched_off')); }

// ---------- Progresso ----------
function persist() {
  const el = video.value;
  const c = current.value;
  if (!req || !c || !el || !el.duration || !Number.isFinite(el.duration) || el.currentTime < 5) return;
  saveProgress({ id: c.mediaId, title: c.title, subtitle: c.subtitle, type: req.type, cover: req.cover, streamUrl: c.url, positionMs: Math.floor(el.currentTime * 1000), durationMs: Math.floor(el.duration * 1000) });
}

function onTime() {
  const el = video.value;
  if (!el) return;
  pos.value = el.currentTime;
  dur.value = Number.isFinite(el.duration) ? el.duration : 0;
  if (isLive || !dur.value || !current.value) return;
  if (pos.value / dur.value >= 0.9 && !isWatched(current.value.mediaId)) toggleWatched(current.value.mediaId);
  if (hasNext.value && !countdownDone && dur.value > 60 && dur.value - pos.value <= 15) startCountdown();
}

// ---------- Episodios ----------
function playIndex(i: number) {
  if (i < 0 || i >= playlist.length) return;
  persist();
  index.value = i;
  panel.value = null;
  load(playlist[i].url, 0);
  showHud(playlist[i].subtitle ?? playlist[i].title);
  wake();
}
function startCountdown() {
  countdownDone = true;
  countdown.value = 6;
  if (countTimer) clearInterval(countTimer);
  countTimer = setInterval(() => {
    if (disposed) return cancelCountdown();
    if (countdown.value <= 1) { cancelCountdown(); playIndex(index.value + 1); } else countdown.value--;
  }, 1000);
  nextTick(() => document.querySelector<HTMLElement>('.player .next [data-autofocus]')?.focus());
}
function cancelCountdown() { if (countTimer) clearInterval(countTimer); countTimer = undefined; countdown.value = 0; }

// ---------- Canais ----------
function zap(c: LiveStream) {
  if (!account.value) return;
  liveId.value = c.id; liveName.value = c.name; panel.value = null;
  recordChannelWatched({ streamId: c.id, name: c.name, streamIcon: c.icon, streamUrl: liveStreamUrl(account.value, c.id) });
  load(liveStreamUrl(account.value, c.id));
  loadNowEpg();
  wake();
}
async function loadNowEpg() {
  nowEpg.value = null;
  if (!isLive || !account.value) return;
  const id = liveId.value;
  const list = await getShortEpg(account.value, id, 2);
  if (!disposed && id === liveId.value) nowEpg.value = list.find(epgIsNow) ?? list[0] ?? null;
}
function zapBy(delta: number) {
  const list = channels.value;
  if (!list.length) return;
  const i = liveIndex.value < 0 ? 0 : (liveIndex.value + delta + list.length) % list.length;
  zap(list[i]);
}

function openPanel(p: 'episodes' | 'channels') {
  if (p === 'episodes' && playlist.length < 2) return;
  if (p === 'channels' && !isLive) return;
  panel.value = p;
  osd.value = true;
  if (hideTimer) clearTimeout(hideTimer);
  // O painel de canais foca o canal atual sozinho quando a lista carrega
  if (p === 'episodes') nextTick(() => (document.querySelector<HTMLElement>('.panel .cur') ?? document.querySelector<HTMLElement>('.panel [data-focusable]'))?.focus());
}
function closePanel() { panel.value = null; wake(); nextTick(() => document.querySelector<HTMLElement>('.player [data-play]')?.focus()); }

function exit() { persist(); teardown(); router.back(); }

// ---------- Teclado (captura antes do spatialNav) ----------
const BACK = new Set([461, 10009, 27, 8]);
function onKey(e: KeyboardEvent) {
  const k = e.keyCode;
  const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };

  // Backspace dentro da busca do painel apaga texto, nao fecha
  const typing = (document.activeElement as HTMLElement | null)?.tagName === 'INPUT';
  if (BACK.has(k) && !(typing && k === 8)) {
    eat();
    if (panel.value) closePanel();
    else if (countdown.value) cancelCountdown();
    else if (osd.value && !error.value && !paused.value) hideOsd();
    else exit();
    return;
  }
  // Painel aberto, erro ou card de proximo episodio: o spatialNav cuida de setas/OK
  const arrows = k >= 37 && k <= 40;
  if (panel.value || error.value) { if (panel.value && hideTimer) clearTimeout(hideTimer); return; }
  if (countdown.value && (arrows || k === 13)) return;

  // Teclas de midia do controle (webOS/Tizen) e atalhos de teclado do Flutter
  if (k === 415) { eat(); video.value?.play().catch(() => {}); wake(); return; }
  if (k === 19) { eat(); video.value?.pause(); return; }
  if (k === 10252 || k === 32) { eat(); toggle(); return; }
  if (k === 413) { eat(); exit(); return; }
  if (k === 417) { eat(); seek(30); return; }
  if (k === 412) { eat(); seek(-30); return; }
  if (k === 77) { eat(); toggleMute(); return; }
  if (k === 70 || k === 65) { eat(); cycleFit(); return; }
  if (k === 69) { eat(); openPanel('episodes'); return; }
  if (k === 71 || k === 67) { eat(); if (isLive) openPanel('channels'); return; }
  if (k === 78 || k === 425 || k === 10233) { eat(); if (hasNext.value) playIndex(index.value + 1); return; }
  if (k === 80 || k === 424 || k === 10232) { eat(); if (hasPrev.value) playIndex(index.value - 1); return; }
  if (k === 427 || k === 33) { eat(); if (isLive) zapBy(-1); return; }
  if (k === 428 || k === 34) { eat(); if (isLive) zapBy(1); return; }

  if (!osd.value) {
    if (k === 37 || k === 39) { eat(); if (isLive) openPanel('channels'); else seek(k === 39 ? 10 : -10); return; }
    if (arrows || k === 13) { eat(); wake(); return; }
    return;
  }
  wake();
  // Timeline focada: esquerda/direita fazem seek em vez de mover o foco
  if ((k === 37 || k === 39) && (document.activeElement as HTMLElement | null)?.dataset.timeline !== undefined) { eat(); seek(k === 39 ? 10 : -10); }
}

function onVisibility() { if (document.hidden) { video.value?.pause(); persist(); } }

onMounted(() => {
  const el = video.value;
  if (!el || !account.value) return;
  window.addEventListener('keydown', onKey, true);
  document.addEventListener('visibilitychange', onVisibility);
  el.addEventListener('error', () => { if (el.getAttribute('src') || hls) error.value = true; });
  el.addEventListener('playing', () => { started.value = true; buffering.value = false; paused.value = false; });
  el.addEventListener('waiting', () => { buffering.value = true; });
  el.addEventListener('pause', () => { paused.value = true; osd.value = true; if (hideTimer) clearTimeout(hideTimer); });
  el.addEventListener('play', () => { paused.value = false; wake(); });
  el.addEventListener('timeupdate', onTime);
  el.addEventListener('ended', () => {
    if (current.value && !isWatched(current.value.mediaId)) toggleWatched(current.value.mediaId);
    // Sem contagem (episodio curto): segue direto. Contagem cancelada: respeita e mostra o OSD.
    if (hasNext.value && !countdownDone) playIndex(index.value + 1);
    else if (!countTimer) { osd.value = true; if (hideTimer) clearTimeout(hideTimer); }
  });
  el.addEventListener('loadedmetadata', () => {
    if (resumeMs > 5000 && Number.isFinite(el.duration) && resumeMs / 1000 < el.duration - 5) {
      el.currentTime = resumeMs / 1000;
      showHud(`${t('player.resuming')} [ ${fmt(resumeMs / 1000)} ]`);
    }
    resumeMs = 0;
  });
  load(currentSrc(), req?.positionMs ?? 0);
  wake();
  if (isLive) { loadNowEpg(); if (!liveQueue.value.length) getLiveCatalog(account.value).then((c) => { allChannels.value = c.streams; }); }
  if (req) saveTimer = setInterval(persist, 5000);
});

onBeforeUnmount(() => {
  disposed = true;
  window.removeEventListener('keydown', onKey, true);
  document.removeEventListener('visibilitychange', onVisibility);
  [hideTimer, hudTimer].forEach((x) => x && clearTimeout(x));
  if (saveTimer) clearInterval(saveTimer);
  cancelCountdown();
  persist();
  teardown();
});
</script>

<template>
  <main class="player" @mousemove="wake">
    <video ref="video" autoplay playsinline :style="{ objectFit: fit }" @click="toggle" />

    <!-- Carregamento com capa (tela de abertura do Flutter) -->
    <div v-if="!started && !error" class="loading">
      <div v-if="req?.cover" class="bg" :style="{ backgroundImage: `url(${req.cover})` }" />
      <div class="center">
        <div v-if="req?.cover" class="poster"><img :src="req.cover" alt="" /></div>
        <AppIcon v-else :path="isLive ? mdiTelevisionClassic : mdiMovieOutline" :size="48" color="var(--text-muted)" />
        <p class="t-section ld-title">{{ title.toUpperCase() }}</p>
        <HankoLoader class="ld-seal" :label="resumeMs > 5000 ? t('player.resuming') : t('player.loading_label')" />
        <p class="t-mono ld-label">{{ resumeMs > 5000 ? `[ ${fmt(resumeMs / 1000)} ]` : t('player.loading_stream') }}</p>
      </div>
    </div>
    <HankoLoader v-else-if="buffering && !error" class="buf" mini :size="32" />

    <!-- OSD -->
    <transition name="fade">
      <div v-if="osd && !error" class="osd">
        <div class="top">
          <button class="cb" data-focusable :title="t('player.back')" @click="exit"><AppIcon :path="mdiArrowLeft" :size="22" /></button>
          <HankoBadge v-if="isLive" text="LIVE" is-live style="margin-left: 12px" />
          <HankoBadge v-else :text="req?.type === 'series' ? 'SÉRIE' : 'FILME'" style="margin-left: 12px" />
          <div class="ttl-box">
            <span class="t-section ttl">{{ title.toUpperCase() }}</span>
            <span v-if="subtitle" class="t-mono sub">{{ subtitle }}</span>
          </div>
          <TechCrosses :count="3" :opacity="0.3" style="margin-right: 12px" />
          <button v-if="!isLive" class="cb" :class="{ on: seen }" data-focusable :title="seen ? t('vod.watched') : t('vod.mark_watched')" @click="toggleSeen"><AppIcon :path="seen ? mdiCheckCircle : mdiCheckCircleOutline" :size="22" /></button>
          <button v-if="!isLive && playlist.length > 1" class="pill t-mono" data-focusable :title="t('player.episodes_tooltip')" @click="openPanel('episodes')"><AppIcon :path="mdiPlaylistPlay" :size="18" /><span>{{ t('player.episodes_menu') }} [ {{ index + 1 }}/{{ playlist.length }} ]</span></button>
          <button v-if="isLive" class="pill t-mono" data-focusable :title="t('player.live_channels_tooltip')" @click="openPanel('channels')"><AppIcon :path="mdiTelevisionClassic" :size="18" /><span>{{ t('player.live_channels') }}</span></button>
        </div>

        <div class="bottom">
          <div v-if="isLive && nowEpg" class="live-epg">
            <HankoBadge :text="t('player.now_playing_tag')" tone="status-live" text-tone="status-live" />
            <span class="t-mono le-time">{{ epgTime(nowEpg) }}</span>
            <span class="le-ttl">{{ nowEpg.title.toUpperCase() }}</span>
            <div class="le-bar"><i :style="{ width: `${epgProgress(nowEpg) * 100}%` }" /></div>
          </div>
          <div v-if="!isLive" class="timeline">
            <span class="t-mono tm">{{ fmt(pos) }}</span>
            <div class="bar" data-focusable data-timeline tabindex="0"><i :style="{ width: dur ? `${(pos / dur) * 100}%` : '0%' }" /><b :style="{ left: dur ? `${(pos / dur) * 100}%` : '0%' }" /></div>
            <span class="t-mono tm">-{{ fmt(dur - pos) }}</span>
          </div>
          <div class="controls">
            <div class="grp">
              <button v-if="hasPrev" class="cb" data-focusable :title="t('player.prev_episode')" @click="playIndex(index - 1)"><AppIcon :path="mdiSkipPrevious" :size="24" /></button>
              <button v-if="!isLive" class="cb" data-focusable title="-10s" @click="seek(-10)"><AppIcon :path="mdiRewind10" :size="24" /></button>
              <button class="cb play" data-focusable data-play :title="paused ? t('player.playing') : t('player.paused')" @click="toggle"><AppIcon :path="paused ? mdiPlay : mdiPause" :size="30" /></button>
              <button v-if="!isLive" class="cb" data-focusable title="+10s" @click="seek(10)"><AppIcon :path="mdiFastForward10" :size="24" /></button>
              <button v-if="hasNext" class="cb" data-focusable :title="t('player.next_episode')" @click="playIndex(index + 1)"><AppIcon :path="mdiSkipNext" :size="24" /></button>
              <template v-if="isLive && channels.length > 1">
                <button class="cb" data-focusable title="CH -" @click="zapBy(-1)"><AppIcon :path="mdiSkipPrevious" :size="24" /></button>
                <button class="cb" data-focusable title="CH +" @click="zapBy(1)"><AppIcon :path="mdiSkipNext" :size="24" /></button>
              </template>
            </div>
            <div class="grp">
              <button class="cb" data-focusable :title="t(muted ? 'player.unmuted' : 'player.muted')" @click="toggleMute"><AppIcon :path="muted ? mdiVolumeOff : mdiVolumeHigh" :size="22" /></button>
              <button class="cb" data-focusable title="-" @click="setVolume(volume - 0.1)"><AppIcon :path="mdiVolumeMinus" :size="22" /></button>
              <span class="t-mono vol">{{ muted ? 0 : Math.round(volume * 100) }}%</span>
              <button class="cb" data-focusable title="+" @click="setVolume(volume + 0.1)"><AppIcon :path="mdiVolumePlus" :size="22" /></button>
              <button class="pill t-mono" data-focusable @click="cycleFit"><AppIcon :path="mdiAspectRatio" :size="18" /><span>{{ fitLabel }}</span></button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- Proximo episodio -->
    <div v-if="countdown && hasNext" class="next">
      <span class="t-mono nx-tag">{{ t('player.next_episode') }} {{ t('player.next_in', { s: countdown }) }}</span>
      <p class="t-section nx-ttl">{{ playlist[index + 1].title.toUpperCase() }}</p>
      <div class="nx-bar"><i :style="{ width: `${(countdown / 6) * 100}%` }" /></div>
      <div class="nx-actions">
        <BrutalistButton autofocus :label="t('player.play_now')" :icon="mdiPlay" :height="38" :font-size="11" @press="playIndex(index + 1)" />
        <BrutalistButton :label="t('common.cancel')" secondary :height="38" :font-size="11" style="margin-left: 8px" @press="cancelCountdown" />
      </div>
    </div>

    <!-- Painel lateral: episodios ou canais -->
    <transition name="fade">
      <LiveEpgPanel v-if="panel === 'channels'" :current-id="liveId" @tune="zap" @close="closePanel" />
    </transition>
    <transition name="slide">
      <aside v-if="panel === 'episodes'" class="panel" data-modal>
        <header class="p-head">
          <span class="t-section">{{ t('player.episodes_menu') }}</span>
          <TechCrosses :count="3" :opacity="0.3" />
        </header>
        <div class="p-list">
          <button v-for="(p, i) in playlist" :key="p.mediaId" class="p-item" :class="{ cur: i === index }" data-focusable @click="playIndex(i)">
            <span class="t-mono p-num">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="p-name">{{ p.title }}</span>
            <HankoBadge v-if="i === index" :text="t('player.now_playing')" tone="accent-cyan" text-tone="accent-cyan" />
            <AppIcon v-else-if="isWatched(p.mediaId)" :path="mdiCheckCircle" :size="16" color="var(--status-live)" />
          </button>
        </div>
      </aside>
    </transition>

    <p v-if="hud" class="hud t-mono">{{ hud }}</p>

    <!-- Erro -->
    <div v-if="error" class="err-wrap" data-modal>
      <div class="err">
        <AppIcon :path="mdiAlertCircleOutline" :size="40" color="var(--status-error)" />
        <p class="t-section err-ttl">{{ t('player.playback_failed') }}</p>
        <p class="t-body err-desc">{{ t('player.stream_error_desc') }}</p>
        <div class="err-actions">
          <BrutalistButton autofocus :label="t('common.retry')" :icon="mdiReload" @press="retry" />
          <BrutalistButton :label="t('player.back')" :icon="mdiArrowLeft" secondary style="margin-left: 10px" @press="exit" />
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.player { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: #000; overflow: hidden; }
video { width: 100%; height: 100%; }

/* Carregamento */
.loading { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: var(--canvas); display: flex; align-items: center; justify-content: center; }
.loading .bg { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background-size: cover; background-position: center; opacity: 0.18; filter: blur(6px); }
.loading .center { position: relative; display: flex; flex-direction: column; align-items: center; padding: 24px; }
.poster { width: 130px; height: 190px; border-radius: 8px; overflow: hidden; border: 1.5px solid rgba(var(--accent-primary-rgb), 0.7); box-shadow: 0 0 24px 4px rgba(0, 0, 0, 0.85); }
.poster img { width: 100%; height: 100%; object-fit: cover; }
.ld-title { margin-top: 18px; font-size: 16px; text-align: center; max-width: 520px; }
.ld-seal { margin-top: 16px; }
.ld-label { margin-top: 10px; font-size: 11px; color: var(--accent-cyan); }
.buf { position: absolute; left: 50%; top: 50%; margin: -16px 0 0 -16px; }

/* OSD */
.osd { position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; justify-content: space-between; padding: 20px 28px; background: linear-gradient(rgba(0, 0, 0, 0.75), transparent 28%, transparent 62%, rgba(0, 0, 0, 0.85)); pointer-events: none; }
.osd button, .osd .bar { pointer-events: auto; }
.top { display: flex; align-items: center; }
.ttl-box { flex: 1; min-width: 0; display: flex; flex-direction: column; margin-left: 12px; }
.ttl { font-size: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sub { font-size: 11px; color: var(--text-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.cb { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin: 0 4px; border-radius: 50%; border: 2px solid transparent; background: rgba(0, 0, 0, 0.35); color: #fff; transition: transform 0.15s, background 0.15s, border-color 0.15s, box-shadow 0.15s; }
.cb.play { width: 58px; height: 58px; background: var(--accent-primary); }
.cb.on { color: var(--status-live); }
.cb:hover { background: var(--surface-hover); }
.cb:focus { outline: none; border-color: var(--accent-cyan); color: var(--accent-cyan); background: var(--surface-hover); transform: scale(1.15); box-shadow: 0 0 16px rgba(0, 210, 255, 0.5); }
.cb.play:focus { background: var(--accent-primary-hi); color: #fff; }
.pill { display: flex; align-items: center; height: 40px; padding: 0 14px; margin-left: 8px; border-radius: 10px; border: 1.5px solid var(--border-hairline); background: rgba(0, 0, 0, 0.45); color: var(--text-primary); font-size: 11px; font-weight: 700; transition: transform 0.15s, border-color 0.15s, box-shadow 0.15s; }
.pill span { margin-left: 8px; white-space: nowrap; }
.pill:focus { outline: none; border-color: var(--accent-cyan); color: var(--accent-cyan); transform: scale(1.05); box-shadow: 0 0 14px rgba(0, 210, 255, 0.4); }

.timeline { display: flex; align-items: center; margin-bottom: 12px; }
.live-epg { display: flex; align-items: center; margin-bottom: 12px; }
.le-time { margin: 0 10px; font-size: 11px; color: var(--accent-cyan); }
.le-ttl { flex: 0 1 auto; min-width: 0; max-width: 45%; margin-right: 14px; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.le-bar { flex: 1; height: 4px; border-radius: 2px; background: rgba(255, 255, 255, 0.2); overflow: hidden; }
.le-bar i { display: block; height: 100%; background: var(--accent-primary); }
.tm { margin: 0 12px; color: var(--text-primary); font-size: 12px; min-width: 52px; text-align: center; }
.bar { position: relative; flex: 1; height: 6px; border-radius: 3px; background: rgba(255, 255, 255, 0.2); border: 2px solid transparent; transition: height 0.15s, border-color 0.15s; }
.bar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 3px; background: var(--accent-primary); }
.bar b { position: absolute; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; background: #fff; opacity: 0; transition: opacity 0.15s; }
.bar:focus { outline: none; height: 10px; border-color: var(--accent-cyan); box-shadow: 0 0 14px rgba(0, 210, 255, 0.45); }
.bar:focus b { opacity: 1; width: 16px; height: 16px; margin: -8px 0 0 -8px; }
.controls { display: flex; align-items: center; justify-content: space-between; }
.grp { display: flex; align-items: center; }
.vol { width: 44px; text-align: center; font-size: 11px; color: var(--text-primary); }

/* Proximo episodio */
.next { position: absolute; right: 28px; bottom: 150px; width: 340px; padding: 16px; border-radius: 12px; background: var(--surface-dialog); border: 1px solid var(--accent-primary); box-shadow: 0 6px 28px rgba(0, 0, 0, 0.7); }
.nx-tag { font-size: 10px; color: var(--accent-cyan); }
.nx-ttl { margin-top: 6px; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nx-bar { height: 3px; margin-top: 10px; border-radius: 2px; background: var(--surface-card); overflow: hidden; }
.nx-bar i { display: block; height: 100%; background: var(--accent-primary); transition: width 1s linear; }
.nx-actions { display: flex; margin-top: 12px; }

/* Painel lateral */
.panel { position: absolute; top: 0; right: 0; bottom: 0; width: 400px; max-width: 90%; display: flex; flex-direction: column; background: rgba(var(--surface-dialog-rgb), 0.96); border-left: 1px solid var(--border-hairline); }
.p-head { display: flex; align-items: center; justify-content: space-between; padding: 20px; font-size: 14px; }
.p-list { flex: 1; overflow-y: auto; padding: 0 12px 16px; }
.p-item { display: flex; align-items: center; width: 100%; padding: 12px; margin-bottom: 6px; border-radius: 10px; border: 2px solid transparent; background: var(--surface-card); color: var(--text-primary); text-align: left; transition: background 0.15s, border-color 0.15s, box-shadow 0.15s; }
.p-item.cur { background: var(--surface-hover); }
.p-item:focus { outline: none; border-color: var(--accent-primary); box-shadow: 0 0 14px rgba(10, 132, 255, 0.4); }
.p-num { margin-right: 12px; font-size: 12px; color: var(--accent-cyan); }
.p-name { flex: 1; min-width: 0; margin-right: 8px; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.hud { position: absolute; left: 50%; top: 80px; transform: translateX(-50%); padding: 8px 16px; border-radius: 8px; background: rgba(var(--surface-dialog-rgb), 0.92); border: 1px solid var(--accent-primary); color: var(--text-primary); font-size: 12px; font-weight: 700; white-space: nowrap; }

/* Erro */
.err-wrap { position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; background: rgba(0, 0, 0, 0.75); }
.err { display: flex; flex-direction: column; align-items: center; max-width: 460px; padding: 28px; border-radius: 14px; border: 1px solid var(--status-error); background: var(--surface-dialog); text-align: center; }
.err-ttl { margin-top: 12px; font-size: 16px; color: var(--status-error); }
.err-desc { margin-top: 8px; color: var(--text-muted); line-height: 1.5; }
.err-actions { display: flex; margin-top: 20px; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.slide-enter-active, .slide-leave-active { transition: transform 0.25s var(--ease); }
.slide-enter-from, .slide-leave-to { transform: translateX(100%); }
</style>
