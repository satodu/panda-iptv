<script setup lang="ts">
// vod_detail_screen.dart (paisagem): backdrop, poster 260 + info, banner de retomada, botoes,
// elenco principal (TMDB) e titulos semelhantes casados com o catalogo IPTV (vod_matcher.dart).
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { mdiAccount, mdiArrowLeft, mdiCheckCircle, mdiCheckCircleOutline, mdiMovieOutline, mdiPlay, mdiReplay, mdiStar, mdiStarOutline } from '@mdi/js';
import { t } from '@/core/i18n';
import { account } from '@/core/session';
import { getVodInfo, vodStreamUrl, type VodDetail, type VodItem } from '@/core/xtream';
import { getMovieCredits, getMovieRuntime, getSimilarMovies, searchMovieId, type TmdbActor, type TmdbMovie } from '@/core/tmdb';
import { findBestMatch, getVodCatalog } from '@/core/catalog';
import { selectedVod } from '@/core/selection';
import { playback } from '@/core/playback';
import { focusFirst } from '@/core/spatialNav';
import { getProgress, isFavorite, isWatched, progressOf, toggleFavorite, toggleWatched } from '@/core/storage';
import { showToast } from '@/core/toast';
import HankoLoader from '@/components/HankoLoader.vue';
import BrutalistSkeleton from '@/components/BrutalistSkeleton.vue';
import AppIcon from '@/components/AppIcon.vue';
import BentoCard from '@/components/BentoCard.vue';
import BrutalistButton from '@/components/BrutalistButton.vue';
import BrutalistEntrance from '@/components/BrutalistEntrance.vue';
import FocusableBlock from '@/components/FocusableBlock.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import TechCrosses from '@/components/TechCrosses.vue';
import TopBarIconButton from '@/components/TopBarIconButton.vue';

const route = useRoute();
const nav = useRouter();
const id = Number(route.params.id);
const item = selectedVod.value;
const detail = ref<VodDetail | null>(null);
const loading = ref(true);
const loadingTmdb = ref(true);
const cast = ref<TmdbActor[]>([]);
const similar = ref<TmdbMovie[]>([]);
const matches = ref<Record<number, VodItem>>({});
const runtime = ref<number>();
const mediaId = `vod_${id}`;
const favId = `vod_${id}`;

const cover = computed(() => detail.value?.cover || item?.icon);
const backdrop = computed(() => detail.value?.backdrop);
const rawName = computed(() => detail.value?.name || item?.name || '');
const name = computed(() => { const u = rawName.value.toUpperCase(); return u.endsWith('.') ? u : `${u}.`; });
const rating = computed(() => (detail.value && detail.value.rating > 0 ? detail.value.rating : item?.rating ?? 0));
const plot = computed(() => detail.value?.plot ?? t('vod.no_plot'));
const saved = computed(() => getProgress(mediaId));
const inProgress = computed(() => !isWatched(mediaId) && !!saved.value && progressOf(saved.value) > 0 && saved.value.positionMs > 5000);
const percent = computed(() => Math.round(progressOf(saved.value) * 100));
const remaining = computed(() => (saved.value ? Math.max(0, Math.round((saved.value.durationMs - saved.value.positionMs) / 60000)) : 0));
const dur = computed(() => { const d = detail.value?.duration; if (d && !['0', '00:00:00', '0m'].includes(d)) return d; return runtime.value ? `${runtime.value} MIN` : undefined; });

onMounted(async () => {
  try { if (account.value) detail.value = await getVodInfo(account.value, id); } catch { /* usa item da grade */ }
  loading.value = false;
  setTimeout(focusFirst, 0);
  loadTmdb();
});

async function loadTmdb() {
  try {
    const tmdbId = await searchMovieId(rawName.value, detail.value?.releaseDate ?? item?.year);
    if (!tmdbId) return;
    const [sim, credits, rt] = await Promise.all([getSimilarMovies(tmdbId), getMovieCredits(tmdbId), dur.value ? Promise.resolve(undefined) : getMovieRuntime(tmdbId)]);
    cast.value = credits; runtime.value = rt; similar.value = sim.slice(0, 20);
    if (sim.length && account.value) {
      const catalog = await getVodCatalog(account.value);
      const m: Record<number, VodItem> = {};
      for (const s of similar.value) { const hit = findBestMatch(s.title, s.releaseDate, catalog); if (hit && hit.id !== id) m[s.id] = hit; }
      matches.value = m;
    }
  } finally { loadingTmdb.value = false; }
}

function play(fromStart: boolean) {
  if (!account.value) return;
  const ext = detail.value?.ext ?? item?.ext ?? 'mp4';
  playback.value = { url: vodStreamUrl(account.value, id, ext), title: rawName.value, subtitle: 'FILME', mediaId, type: 'vod', cover: cover.value, positionMs: fromStart ? 0 : saved.value?.positionMs ?? 0 };
  nav.push('/watch');
}
function openSimilar(m: TmdbMovie) {
  const hit = matches.value[m.id];
  if (!hit) { showToast(t('vod.not_in_list')); return; }
  selectedVod.value = hit;
  nav.push(`/vod/${hit.id}`);
}
const openActor = (a: TmdbActor) => nav.push({ path: `/actor/${a.id}`, query: { name: a.name, photo: a.photo } });
const fav = () => showToast(t(toggleFavorite({ id: favId, title: rawName.value, type: 'vod', cover: cover.value, genre: detail.value?.genre, rating: rating.value }) ? 'vod.fav_added' : 'vod.fav_removed'));
const seen = () => showToast(t(toggleWatched(mediaId) ? 'player.watched_on' : 'player.watched_off'));
</script>

<template>
  <div class="screen">
    <div v-if="backdrop" class="backdrop" :style="{ backgroundImage: `url(${backdrop})` }" />
    <header class="bar">
      <TopBarIconButton :icon="mdiArrowLeft" :title="t('player.back')" @press="nav.back()" />
      <span class="t-title ttl">{{ t('vod.details_title') }}</span>
      <TopBarIconButton :icon="isWatched(mediaId) ? mdiCheckCircle : mdiCheckCircleOutline" :title="t('vod.watched')" :style="{ color: isWatched(mediaId) ? 'var(--status-live)' : undefined }" @press="seen" />
      <TopBarIconButton :icon="isFavorite(favId) ? mdiStar : mdiStarOutline" :title="t('vod.favorite')" :style="{ color: isFavorite(favId) ? 'var(--status-live)' : undefined, marginLeft: '4px' }" @press="fav" />
      <TechCrosses :count="3" :opacity="0.2" style="margin-left: 8px" />
    </header>
    <div v-if="loading" class="load"><HankoLoader :label="t('loader.movie')" /></div>
    <main v-else class="body">
      <div class="row">
        <FocusableBlock class="poster-wrap">
          <div class="poster"><img v-if="cover" :src="cover" alt="" /><AppIcon v-else :path="mdiMovieOutline" :size="48" color="var(--text-muted)" /></div>
        </FocusableBlock>
        <section class="info">
          <div class="badges">
            <HankoBadge v-if="isWatched(mediaId)" text="VISTO" tone="status-live" text-tone="status-live" />
            <HankoBadge v-if="rating > 0" :text="`★ ${rating.toFixed(1)}`" text-tone="accent-primary" />
            <HankoBadge v-if="dur" :text="dur" />
            <HankoBadge v-if="detail?.releaseDate" :text="detail.releaseDate" />
            <HankoBadge text="1080P HD" tone="accent-cyan" text-tone="accent-cyan" />
          </div>
          <FocusableBlock style="margin-top: 14px"><h1 class="t-display">{{ name }}</h1></FocusableBlock>
          <p v-if="detail?.genre" class="t-mono genre">{{ detail.genre.toUpperCase() }}</p>
          <FocusableBlock style="margin-top: 12px"><p class="t-body plot">{{ plot }}</p></FocusableBlock>
          <p v-if="detail?.director" class="t-mono credit" style="margin-top: 20px">{{ t('vod.director') }}: {{ detail.director }}</p>
          <p v-if="detail?.cast && !cast.length" class="t-mono credit clamp">{{ t('vod.cast') }}: {{ detail.cast }}</p>

          <BentoCard v-if="inProgress && saved" class="resume" padding="12px 14px" :radius="10" @press="play(false)">
            <div class="rs-row">
              <span class="rs-icon"><AppIcon :path="mdiPlay" :size="24" color="var(--accent-primary)" /></span>
              <div class="rs-body">
                <div class="rs-meta t-mono"><span>{{ remaining > 0 ? t('vod.remaining', { m: remaining }) : '' }}</span><span style="color: var(--accent-cyan)">[ {{ percent }}% ]</span></div>
                <p class="t-section rs-ttl">{{ t('vod.continue_from') }}</p>
                <div class="rs-bar"><i :style="{ width: `${percent}%` }" /></div>
              </div>
            </div>
          </BentoCard>

          <div class="actions">
            <BrutalistButton autofocus :label="inProgress ? t('vod.continue_movie') : t('vod.watch_now')" :icon="mdiPlay" style="width: 220px" @press="play(false)" />
            <BrutalistButton v-if="inProgress" :label="t('vod.from_start')" :icon="mdiReplay" secondary style="margin-left: 10px" @press="play(true)" />
            <BrutalistButton :label="isWatched(mediaId) ? t('vod.watched') : t('vod.mark_watched')" :icon="isWatched(mediaId) ? mdiCheckCircle : mdiCheckCircleOutline" secondary style="margin-left: 10px" @press="seen" />
            <BrutalistButton :label="isFavorite(favId) ? t('vod.saved') : t('vod.favorite')" :icon="isFavorite(favId) ? mdiStar : mdiStarOutline" secondary style="margin-left: 10px" @press="fav" />
          </div>
        </section>
      </div>

      <!-- Elenco principal -->
      <section v-if="cast.length || loadingTmdb" class="sect">
        <div class="sect-head">
          <span class="t-section sect-ttl">{{ t('vod.main_cast') }}</span>
          <HankoBadge text="TMDB" tone="accent-cyan" text-tone="accent-cyan" style="margin-left: 8px" />
          <span class="sp" /><TechCrosses :count="3" :spacing="6" />
        </div>
        <div v-if="!cast.length" class="hint"><HankoLoader compact :label="t('vod.loading_cast')" /></div>
        <div v-else class="hscroll">
          <BrutalistEntrance v-for="(a, i) in cast" :key="a.id" :index="i" class="h-item">
            <BentoCard padding="8px" :radius="10" @press="openActor(a)">
              <div class="actor">
                <div class="face"><img v-if="a.photo" :src="a.photo" alt="" loading="lazy" /><AppIcon v-else :path="mdiAccount" :size="30" color="var(--text-disabled)" /></div>
                <p class="a-name">{{ a.name }}</p>
                <p v-if="a.character" class="t-mono a-char">{{ a.character }}</p>
              </div>
            </BentoCard>
          </BrutalistEntrance>
        </div>
      </section>

      <!-- Titulos semelhantes -->
      <section v-if="similar.length || loadingTmdb" class="sect">
        <div class="sect-head">
          <span class="t-section sect-ttl">{{ t('vod.similar') }}</span>
          <HankoBadge :text="loadingTmdb ? t('vod.syncing') : `[ ${similar.length} ]`" style="margin-left: 8px" text-tone="accent-primary" />
          <span class="sp" /><TechCrosses :count="3" :spacing="6" />
        </div>
        <div v-if="loadingTmdb" class="hscroll"><BrutalistSkeleton v-for="n in 6" :key="n" variant="movie" class="h-item" /></div>
        <div v-else class="hscroll">
          <BrutalistEntrance v-for="(m, i) in similar" :key="m.id" :index="i" class="h-item">
            <BentoCard padding="0" :radius="10" @press="openSimilar(m)">
              <div class="sim">
                <div class="sim-poster">
                  <img v-if="m.poster" :src="m.poster" alt="" loading="lazy" />
                  <AppIcon v-else :path="mdiMovieOutline" :size="32" color="var(--text-disabled)" />
                  <HankoBadge v-if="matches[m.id]" class="tl" text="PLAY" tone="status-live" text-tone="status-live" />
                  <HankoBadge v-if="m.rating > 0" class="br" :text="`★ ${m.rating.toFixed(1)}`" text-tone="accent-primary" />
                </div>
                <p class="sim-name" :class="{ dim: !matches[m.id] }">{{ m.title }}</p>
              </div>
            </BentoCard>
          </BrutalistEntrance>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.screen { position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; }
.backdrop { position: absolute; top: 0; left: 0; right: 0; height: 60%; background-size: cover; background-position: center top; opacity: 0.16; pointer-events: none; }
.backdrop::after { content: ''; position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: linear-gradient(rgba(var(--canvas-rgb), 0.2), var(--canvas)); }
.bar { position: relative; display: flex; align-items: center; padding: 12px 16px; }
.ttl { flex: 1; margin-left: 4px; font-size: 16px; }
.load { display: flex; justify-content: center; margin-top: 80px; }
.body { position: relative; flex: 1; overflow-y: auto; padding: 24px; }
.row { display: flex; align-items: flex-start; }
.poster-wrap { width: 260px; flex: none; margin-right: 32px; }
.poster { position: relative; width: 100%; height: 0; padding-bottom: 150%; border-radius: 14px; overflow: hidden; background: var(--surface-card); display: flex; align-items: center; justify-content: center; }
.poster img { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; }
.info { flex: 1; min-width: 0; }
.badges { display: flex; flex-wrap: wrap; }
.badges > * { margin: 0 8px 8px 0; }
.genre { color: var(--accent-cyan); margin-top: 8px; }
.plot { line-height: 1.5; }
.credit { color: var(--text-muted); margin-top: 4px; }
.clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.actions { display: flex; flex-wrap: wrap; margin-top: 16px; }

.resume { margin-top: 14px; max-width: 520px; background: var(--surface-hover); }
.rs-row { display: flex; align-items: center; }
.rs-icon { display: flex; padding: 10px; margin-right: 12px; border-radius: 8px; background: rgba(var(--accent-primary-rgb), 0.15); border: 1px solid rgba(var(--accent-primary-rgb), 0.4); }
.rs-body { flex: 1; min-width: 0; }
.rs-meta { display: flex; justify-content: space-between; font-size: 10px; color: var(--text-muted); }
.rs-ttl { margin-top: 5px; font-size: 13px; }
.rs-bar { height: 3px; margin-top: 8px; border-radius: 2px; background: var(--surface-card); overflow: hidden; }
.rs-bar i { display: block; height: 100%; background: var(--accent-primary); }

.sect { margin-top: 32px; }
.sect-head { display: flex; align-items: center; }
.sect-ttl { font-size: 16px; }
.sp { flex: 1; }
.hint { display: flex; justify-content: center; padding: 16px 0; }
.hscroll { display: flex; overflow-x: auto; overflow-y: visible; padding: 14px 6px 10px; margin: 0 -6px; }
.h-item { flex: none; margin-right: 14px; }
.actor { width: 95px; display: flex; flex-direction: column; align-items: center; }
.face { width: 60px; height: 60px; border-radius: 30px; overflow: hidden; background: var(--surface-hover); display: flex; align-items: center; justify-content: center; }
.face img { width: 100%; height: 100%; object-fit: cover; }
.a-name { margin-top: 8px; width: 100%; font-size: 11px; font-weight: 600; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.a-char { margin-top: 2px; width: 100%; font-size: 9px; color: var(--text-muted); text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sim { width: 125px; }
.sim-poster { position: relative; height: 188px; background: var(--surface-hover); display: flex; align-items: center; justify-content: center; }
.sim-poster img { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; }
.tl { position: absolute; top: 6px; left: 6px; }
.br { position: absolute; bottom: 6px; right: 6px; background: rgba(0, 0, 0, 0.6) !important; }
.sim-name { padding: 8px; font-size: 11px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dim { color: var(--text-muted); }
</style>
