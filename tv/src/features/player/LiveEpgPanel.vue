<script setup lang="ts">
// live_channel_epg_panel.dart (paisagem): 3 colunas em cascata — categorias | canais (busca) | guia EPG.
// Foco num canal = preview do EPG; OK = sintoniza. O Voltar e tratado pelo PlayerView.
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { mdiCalendarRemoveOutline, mdiClockOutline, mdiClose, mdiFormatListBulleted, mdiMagnify, mdiPlay, mdiTelevisionClassic } from '@mdi/js';
import { t } from '@/core/i18n';
import { account } from '@/core/session';
import { getLiveCatalog } from '@/core/catalog';
import { channelNumber, epgIsNow, epgProgress, epgRemaining, epgTime, getShortEpg, resolutionTag, type EpgItem, type LiveCategory, type LiveStream } from '@/core/xtream';
import AppIcon from '@/components/AppIcon.vue';
import BrutalistButton from '@/components/BrutalistButton.vue';
import FocusableBlock from '@/components/FocusableBlock.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import HankoLoader from '@/components/HankoLoader.vue';
import TechCrosses from '@/components/TechCrosses.vue';

const props = defineProps<{ currentId: number }>();
const emit = defineEmits<{ (e: 'tune', c: LiveStream): void; (e: 'close'): void }>();

const PAGE = 80;
const loading = ref(true);
const categories = ref<LiveCategory[]>([]);
const streams = ref<LiveStream[]>([]);
const category = ref('all');
const query = ref('');
const shown = ref(PAGE);
const preview = ref<LiveStream | null>(null);
const epg = ref<EpgItem[] | null>(null);
const epgLoading = ref(false);
const epgCache = new Map<number, EpgItem[]>();
let previewTimer: ReturnType<typeof setTimeout> | undefined;
let alive = true;

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return streams.value.filter((s) => (category.value === 'all' || s.categoryId === category.value) && (!q || s.name.toLowerCase().includes(q)));
});
const visible = computed(() => filtered.value.slice(0, shown.value));
const countIn = (id: string) => (id === 'all' ? streams.value.length : streams.value.filter((s) => s.categoryId === id).length);
const playing = computed(() => preview.value?.id === props.currentId);

// Programa no ar + proximos (se nenhum estiver "agora", o primeiro conta como atual)
const schedule = computed(() => {
  const list = epg.value ?? [];
  let now = list.find(epgIsNow);
  if (!now && list.length) now = list[0];
  return { now, next: list.filter((e) => e !== now) };
});

onMounted(async () => {
  if (!account.value) return;
  const cat = await getLiveCatalog(account.value);
  if (!alive) return;
  categories.value = cat.categories;
  streams.value = cat.streams;
  loading.value = false;
  const cur = streams.value.find((s) => s.id === props.currentId) ?? streams.value[0];
  if (!cur) return;
  const idx = streams.value.indexOf(cur);
  if (idx >= shown.value) shown.value = idx + PAGE / 2;
  setPreview(cur, true);
  await nextTick();
  document.querySelector<HTMLElement>(`.epg-panel [data-ch="${cur.id}"]`)?.focus();
});
onBeforeUnmount(() => { alive = false; if (previewTimer) clearTimeout(previewTimer); });

// Debounce: segurar a seta no controle nao dispara um request de EPG por canal
function setPreview(c: LiveStream, now = false) {
  if (preview.value?.id === c.id) return;
  preview.value = c;
  if (previewTimer) clearTimeout(previewTimer);
  const cached = epgCache.get(c.id);
  if (cached) { epg.value = cached; epgLoading.value = false; return; }
  epg.value = null; epgLoading.value = true;
  previewTimer = setTimeout(async () => {
    if (!account.value) return;
    const list = await getShortEpg(account.value, c.id);
    epgCache.set(c.id, list);
    if (alive && preview.value?.id === c.id) { epg.value = list; epgLoading.value = false; }
  }, now ? 0 : 280);
}

function pickCategory(id: string) { category.value = id; shown.value = PAGE; }
function press(c: LiveStream) { if (c.id === props.currentId) emit('close'); else emit('tune', c); }
</script>

<template>
  <div class="epg-panel" data-modal>
    <header class="head">
      <AppIcon :path="mdiTelevisionClassic" :size="20" color="var(--accent-primary)" />
      <span class="t-section h-ttl">{{ t('player.live_channels') }}</span>
      <TechCrosses :count="3" :opacity="0.3" />
      <span class="sp" />
      <button class="close" data-focusable :title="t('player.back')" @click="emit('close')"><AppIcon :path="mdiClose" :size="20" /></button>
    </header>

    <div v-if="loading" class="center"><HankoLoader :label="t('loader.channels')" /></div>
    <div v-else class="cols">
      <!-- Coluna 1: categorias -->
      <section class="col cats">
        <p class="col-ttl t-mono"><AppIcon :path="mdiFormatListBulleted" :size="14" /> {{ t('player.categories') }}</p>
        <div class="scroll">
          <button class="item cat" :class="{ sel: category === 'all' }" data-focusable @click="pickCategory('all')">
            <span class="name">{{ t('player.all_channels') }}</span><span class="t-mono cnt">{{ countIn('all') }}</span>
          </button>
          <button v-for="c in categories" :key="c.id" class="item cat" :class="{ sel: category === c.id }" data-focusable @click="pickCategory(c.id)">
            <span class="name">{{ c.name.toUpperCase() }}</span><span class="t-mono cnt">{{ countIn(c.id) }}</span>
          </button>
        </div>
      </section>

      <!-- Coluna 2: canais -->
      <section class="col chans">
        <label class="search">
          <AppIcon :path="mdiMagnify" :size="16" color="var(--text-muted)" />
          <input v-model="query" data-focusable :placeholder="t('player.search_channels')" @input="shown = PAGE" />
        </label>
        <p class="t-mono count">{{ filtered.length }} {{ t('live.channels_count') }}</p>
        <div class="scroll">
          <p v-if="!filtered.length" class="t-mono empty">{{ t('live.empty') }}</p>
          <button
            v-for="c in visible" :key="c.id" class="item ch" :class="{ cur: c.id === currentId, pv: preview?.id === c.id }" :data-ch="c.id" data-focusable
            @focus="setPreview(c)" @click="press(c)"
          >
            <span class="logo"><img v-if="c.icon" :src="c.icon" alt="" loading="lazy" /><AppIcon v-else :path="mdiTelevisionClassic" :size="18" color="var(--text-muted)" /></span>
            <span class="ch-main">
              <span class="t-mono num">{{ channelNumber(c) }}</span>
              <span class="name">{{ c.name }}</span>
            </span>
            <HankoBadge v-if="c.id === currentId" :text="t('player.now_playing_tag')" is-live />
          </button>
          <button v-if="shown < filtered.length" class="item more t-mono" data-focusable @click="shown += PAGE">+ {{ filtered.length - shown }}</button>
        </div>
      </section>

      <!-- Coluna 3: guia do canal em preview -->
      <section class="col guide">
        <template v-if="preview">
          <div class="g-head">
            <span class="g-logo"><img v-if="preview.icon" :src="preview.icon" alt="" /><AppIcon v-else :path="mdiTelevisionClassic" :size="24" color="var(--text-muted)" /></span>
            <div class="g-info">
              <div class="g-tags">
                <span class="t-mono g-num">{{ channelNumber(preview) }}</span>
                <HankoBadge :text="resolutionTag(preview.name)" text-tone="accent-primary" style="margin-left: 8px" />
                <HankoBadge v-if="playing" :text="t('player.now_playing_tag')" tone="status-live" text-tone="status-live" style="margin-left: 6px" />
              </div>
              <p class="g-name">{{ preview.name }}</p>
            </div>
            <BrutalistButton v-if="!playing" :label="t('player.tune')" :icon="mdiPlay" :height="38" :font-size="11" @press="emit('tune', preview)" />
          </div>
          <div class="g-bar t-mono"><AppIcon :path="mdiClockOutline" :size="14" color="var(--accent-cyan)" /><span>{{ t('player.channel_epg') }}</span><span class="sp" /><TechCrosses :count="2" /></div>
          <div class="g-body">
            <div v-if="epgLoading" class="center"><HankoLoader mini :size="28" /></div>
            <div v-else-if="!schedule.now" class="center no-epg">
              <AppIcon :path="mdiCalendarRemoveOutline" :size="48" color="var(--text-muted)" />
              <p class="no-ttl">{{ t('player.no_epg') }}</p>
              <p class="t-mono no-desc">{{ t('player.no_epg_desc') }}</p>
            </div>
            <template v-else>
              <FocusableBlock class="now">
                <div class="now-top"><HankoBadge :text="t('player.on_air_now')" tone="status-live" text-tone="status-live" /><span class="sp" /><span class="t-mono time">{{ epgTime(schedule.now) }}</span></div>
                <p class="now-ttl">{{ schedule.now.title.toUpperCase() }}</p>
                <p v-if="schedule.now.description" class="now-desc">{{ schedule.now.description }}</p>
                <div class="prog"><i :style="{ width: `${epgProgress(schedule.now) * 100}%` }" /></div>
                <div class="now-foot t-mono">
                  <span>{{ t('player.elapsed', { p: Math.round(epgProgress(schedule.now) * 100) }) }}</span>
                  <span v-if="epgRemaining(schedule.now) > 0" style="color: var(--accent-cyan)">{{ t('player.remaining_min', { m: epgRemaining(schedule.now) }) }}</span>
                </div>
              </FocusableBlock>
              <p v-if="schedule.next.length" class="t-mono up">{{ t('player.up_next') }}</p>
              <FocusableBlock v-for="e in schedule.next" :key="e.id + e.start" class="nx">
                <span class="t-mono nx-time">{{ epgTime(e) }}</span>
                <span class="nx-main"><span class="nx-ttl">{{ e.title }}</span><span v-if="e.description" class="nx-desc">{{ e.description }}</span></span>
              </FocusableBlock>
            </template>
          </div>
        </template>
        <div v-else class="center t-mono">{{ t('live.empty') }}</div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.epg-panel { position: absolute; top: 0; left: 0; right: 0; bottom: 0; z-index: 5; display: flex; flex-direction: column; background: rgba(var(--canvas-rgb), 0.94); }
.head { display: flex; align-items: center; padding: 14px 20px; border-bottom: 1px solid var(--border-hairline); }
.h-ttl { margin: 0 12px 0 10px; font-size: 15px; }
.sp { flex: 1; }
.close { display: flex; padding: 8px; border-radius: 8px; border: 2px solid transparent; color: var(--text-primary); }
.close:focus { outline: none; border-color: var(--accent-cyan); color: var(--accent-cyan); background: var(--surface-hover); }
.center { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; }
.cols { flex: 1; min-height: 0; display: flex; }
.col { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--border-hairline); }
.cats { width: 250px; flex: none; }
.chans { width: 350px; flex: none; }
.guide { flex: 1; min-width: 0; border-right: 0; background: var(--surface-card); }
.col-ttl { display: flex; align-items: center; padding: 14px 14px 8px; font-size: 11px; font-weight: 700; }
.col-ttl > :first-child { margin-right: 6px; }
.scroll { flex: 1; overflow-y: auto; padding: 4px 10px 14px; }

.item { display: flex; align-items: center; width: 100%; margin-bottom: 4px; padding: 10px 12px; border-radius: 8px; border: 1.2px solid transparent; background: transparent; color: var(--text-primary); text-align: left; transition: background 0.15s, border-color 0.15s, box-shadow 0.15s, transform 0.15s; }
.item:focus { outline: none; background: var(--surface-hover); border: 1.6px solid var(--accent-cyan); box-shadow: 0 0 12px rgba(0, 210, 255, 0.3); }
.item .name { flex: 1; min-width: 0; font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cat.sel { background: rgba(var(--accent-primary-rgb), 0.12); border-color: rgba(var(--accent-primary-rgb), 0.5); color: var(--accent-primary); }
.cnt { margin-left: 8px; font-size: 10px; }
.search { display: flex; align-items: center; margin: 12px 10px 0; padding: 0 10px; height: 38px; border-radius: 8px; background: var(--surface-card); border: 1px solid var(--border-hairline); }
.search input { flex: 1; min-width: 0; margin-left: 8px; background: transparent; border: 0; outline: none; color: var(--text-primary); font: 500 12px var(--font-mono); }
.search:focus-within { border-color: var(--accent-cyan); }
.count { padding: 8px 14px 4px; font-size: 10px; }
.empty { padding: 20px; text-align: center; }
.ch { padding: 8px 10px; }
.ch.cur { border-color: rgba(var(--status-live-rgb), 0.6); background: rgba(var(--status-live-rgb), 0.06); }
.ch.pv:not(:focus) { background: var(--surface-card); }
.logo { width: 38px; height: 38px; flex: none; margin-right: 10px; display: flex; align-items: center; justify-content: center; border-radius: 6px; background: var(--surface-card); overflow: hidden; }
.logo img { width: 100%; height: 100%; object-fit: contain; }
.ch-main { flex: 1; min-width: 0; display: flex; flex-direction: column; margin-right: 6px; }
.num { font-size: 10px; color: var(--accent-cyan); }
.more { justify-content: center; color: var(--accent-primary); }

.g-head { display: flex; align-items: center; padding: 16px; background: var(--canvas); border-bottom: 1px solid var(--border-hairline); }
.g-logo { width: 52px; height: 52px; flex: none; padding: 6px; margin-right: 14px; display: flex; align-items: center; justify-content: center; border-radius: 8px; background: var(--surface-card); border: 1px solid rgba(var(--accent-primary-rgb), 0.5); }
.g-logo img { width: 100%; height: 100%; object-fit: contain; }
.g-info { flex: 1; min-width: 0; margin-right: 12px; }
.g-tags { display: flex; align-items: center; }
.g-num { font-size: 11px; font-weight: 700; color: var(--accent-cyan); }
.g-name { margin-top: 4px; font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.g-bar { display: flex; align-items: center; padding: 8px 16px; background: var(--surface-hover); font-size: 11px; color: var(--text-primary); }
.g-bar > :first-child { margin-right: 6px; }
.g-body { flex: 1; min-height: 0; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; }
.no-ttl { margin-top: 12px; font-size: 13px; font-weight: 600; }
.no-desc { margin-top: 6px; font-size: 11px; max-width: 320px; }
.now { flex: none; padding: 14px; background: var(--canvas); border: 1.5px solid var(--accent-primary) !important; box-shadow: 0 2px 12px rgba(var(--accent-primary-rgb), 0.15); }
.now:focus { border-color: var(--accent-cyan) !important; }
.now-top { display: flex; align-items: center; }
.time { font-size: 11px; font-weight: 600; color: var(--accent-cyan); }
.now-ttl { margin-top: 8px; font-size: 15px; font-weight: 600; color: #fff; }
.now-desc { margin-top: 6px; font-size: 11px; line-height: 1.4; color: var(--text-muted); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.prog { height: 4px; margin-top: 10px; border-radius: 4px; background: var(--border-hairline); overflow: hidden; }
.prog i { display: block; height: 100%; background: var(--accent-primary); }
.now-foot { display: flex; justify-content: space-between; margin-top: 6px; font-size: 9px; }
.up { margin: 16px 0 6px; font-size: 11px; font-weight: 700; }
.nx { flex: none; display: flex; align-items: flex-start; margin-bottom: 6px; padding: 10px 12px; background: var(--canvas); border: 1px solid var(--border-hairline); border-radius: 8px; }
.nx-time { flex: none; margin-right: 10px; padding: 2px 6px; border-radius: 4px; background: var(--surface-hover); font-size: 10px; font-weight: 600; color: var(--accent-cyan); }
.nx-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.nx-ttl { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nx-desc { margin-top: 2px; font-size: 10px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
