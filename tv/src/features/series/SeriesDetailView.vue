<script setup lang="ts">
// series_detail_screen.dart (paisagem): poster 140 + info; abas EPISODIOS / SEMELHANTES; temporadas e episodios.
// Semelhantes (TMDB /tv recommendations casado com o catalogo IPTV) ainda nao existe no Flutter: ver Paridade no README.
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { mdiArrowLeft, mdiCheckCircle, mdiCheckCircleOutline, mdiMovieOutline, mdiPlayCircle, mdiStar, mdiStarOutline } from '@mdi/js';
import { t } from '@/core/i18n';
import { account } from '@/core/session';
import { getSeriesInfo, seriesStreamUrl, type Episode, type SeriesDetail, type SeriesItem } from '@/core/xtream';
import { getSimilarTv, searchTvId, type TmdbMovie } from '@/core/tmdb';
import { findBestMatch, getSeriesCatalog } from '@/core/catalog';
import { selectedSeries } from '@/core/selection';
import { playback } from '@/core/playback';
import { focusFirst } from '@/core/spatialNav';
import { getProgress, isFavorite, isWatched, progressOf, toggleFavorite, toggleWatched } from '@/core/storage';
import { showToast } from '@/core/toast';
import HankoLoader from '@/components/HankoLoader.vue';
import AppIcon from '@/components/AppIcon.vue';
import BentoCard from '@/components/BentoCard.vue';
import BrutalistButton from '@/components/BrutalistButton.vue';
import BrutalistEntrance from '@/components/BrutalistEntrance.vue';
import BrutalistSkeleton from '@/components/BrutalistSkeleton.vue';
import CategoryChip from '@/components/CategoryChip.vue';
import FocusableBlock from '@/components/FocusableBlock.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import TechCrosses from '@/components/TechCrosses.vue';
import TopBarIconButton from '@/components/TopBarIconButton.vue';

const route = useRoute();
const nav = useRouter();
const id = Number(route.params.id);
const item = selectedSeries.value;
const detail = ref<SeriesDetail | null>(null);
const season = ref('');
const loading = ref(true);
const favId = `series_${id}`;
const tab = ref<'episodes' | 'similar'>('episodes');
const similar = ref<TmdbMovie[]>([]);
const matches = ref<Record<number, SeriesItem>>({});
const loadingSimilar = ref(true);

const cover = computed(() => detail.value?.cover || item?.cover);
const name = computed(() => { const u = (detail.value?.name || item?.name || '').toUpperCase(); return u.endsWith('.') ? u : `${u}.`; });
const rating = computed(() => (detail.value && detail.value.rating > 0 ? detail.value.rating : item?.rating ?? 0));
const episodes = computed(() => (detail.value && season.value ? detail.value.episodes[season.value] ?? [] : []));
const epId = (e: Episode) => `series_${id}_${e.id}`;
const okDur = (d?: string) => !!d && !['0', '00:00:00', '0:00', '0m'].includes(d);

onMounted(async () => {
  try {
    if (account.value) { detail.value = await getSeriesInfo(account.value, id); season.value = detail.value.seasons[0] ?? ''; }
  } catch { /* sem detalhes */ }
  loading.value = false;
  setTimeout(focusFirst, 0);
  loadSimilar();
});

async function loadSimilar() {
  try {
    const tmdbId = await searchTvId(detail.value?.name || item?.name || '', detail.value?.releaseDate ?? item?.year);
    if (!tmdbId) return;
    similar.value = (await getSimilarTv(tmdbId)).slice(0, 20);
    if (similar.value.length && account.value) {
      const catalog = await getSeriesCatalog(account.value);
      const m: Record<number, SeriesItem> = {};
      for (const sm of similar.value) { const hit = findBestMatch(sm.title, sm.releaseDate, catalog); if (hit && hit.id !== id) m[sm.id] = hit; }
      matches.value = m;
    }
  } finally { loadingSimilar.value = false; }
}
function openSimilar(m: TmdbMovie) {
  const hit = matches.value[m.id];
  if (!hit) { showToast(t('vod.not_in_list')); return; }
  selectedSeries.value = hit;
  nav.push(`/series/${hit.id}`);
}

const toItem = (e: Episode) => ({ url: seriesStreamUrl(account.value!, e.id, e.ext), title: e.title, subtitle: `${name.value} // T${season.value}E${e.num}`, mediaId: epId(e) });
function play(e: Episode) {
  if (!account.value) return;
  const saved = getProgress(epId(e));
  const playlist = episodes.value.map(toItem);
  playback.value = { ...toItem(e), type: 'series', cover: cover.value, positionMs: saved && !isWatched(epId(e)) ? saved.positionMs : 0, playlist, index: episodes.value.indexOf(e) };
  nav.push('/watch');
}
const fav = () => showToast(toggleFavorite({ id: favId, title: detail.value?.name || item?.name || '', type: 'series', cover: cover.value, genre: detail.value?.genre }) ? t('vod.fav_added') : t('vod.fav_removed'));
</script>

<template>
  <div class="screen">
    <header class="bar">
      <TopBarIconButton :icon="mdiArrowLeft" title="Voltar" @press="nav.back()" />
      <span class="t-title ttl">{{ t('series.details_title') }}</span>
      <TopBarIconButton :icon="isFavorite(favId) ? mdiStar : mdiStarOutline" title="Favorito" :style="{ color: isFavorite(favId) ? 'var(--status-live)' : undefined }" @press="fav" />
      <TechCrosses :count="3" :opacity="0.2" style="margin-left: 8px" />
    </header>
    <div v-if="loading" class="load"><HankoLoader :label="t('loader.show')" /></div>
    <main v-else class="body">
      <div class="row">
        <FocusableBlock class="poster-wrap">
          <div class="poster"><img v-if="cover" :src="cover" alt="" /><AppIcon v-else :path="mdiMovieOutline" :size="40" color="var(--text-muted)" /></div>
        </FocusableBlock>
        <section class="info">
          <div class="badges">
            <HankoBadge v-if="rating > 0" :text="`★ ${rating.toFixed(1)}`" text-tone="accent-primary" />
            <HankoBadge v-if="detail?.releaseDate" :text="detail.releaseDate" />
            <HankoBadge v-if="detail" :text="`${detail.seasons.length} TEMP.`" tone="accent-cyan" text-tone="accent-cyan" />
          </div>
          <FocusableBlock style="margin-top: 14px"><h1 class="t-display" style="font-size: 24px">{{ name }}</h1></FocusableBlock>
          <p v-if="detail?.genre" class="t-mono genre">{{ detail.genre.toUpperCase() }}</p>
          <FocusableBlock style="margin-top: 8px"><p class="t-body plot">{{ detail?.plot ?? t('vod.no_plot') }}</p></FocusableBlock>
          <p v-if="detail?.cast" class="t-mono credit clamp">ELENCO: {{ detail.cast }}</p>
          <BrutalistButton :label="isFavorite(favId) ? 'Salvo nos favoritos' : 'Adicionar aos favoritos'" :icon="isFavorite(favId) ? mdiStar : mdiStarOutline" secondary :height="36" :font-size="12" style="margin-top: 10px" @press="fav" />
        </section>
      </div>

      <nav class="tabs">
        <CategoryChip :label="t('series.episodes_tab')" :selected="tab === 'episodes'" @press="tab = 'episodes'" />
        <CategoryChip :label="loadingSimilar ? `${t('series.similar_tab')} ${t('vod.syncing')}` : `${t('series.similar_tab')} [ ${similar.length} ]`" :selected="tab === 'similar'" @press="tab = 'similar'" />
      </nav>

      <section v-if="tab === 'similar'" class="eps">
        <div class="head"><h2 class="t-section">{{ t('series.similar_title') }}</h2><TechCrosses :count="3" :opacity="0.2" /></div>
        <div v-if="loadingSimilar" class="sim-grid"><BrutalistSkeleton v-for="n in 6" :key="n" variant="movie" width="100%" /></div>
        <p v-else-if="!similar.length" class="empty t-mono">{{ t('series.no_similar') }}</p>
        <div v-else class="sim-grid">
          <BrutalistEntrance v-for="(m, i) in similar" :key="m.id" :index="i">
            <BentoCard padding="0" :radius="10" @press="openSimilar(m)">
              <div class="sim-poster">
                <img v-if="m.poster" :src="m.poster" alt="" loading="lazy" />
                <AppIcon v-else :path="mdiMovieOutline" :size="32" color="var(--text-disabled)" />
                <HankoBadge v-if="matches[m.id]" class="tl" text="PLAY" tone="status-live" text-tone="status-live" />
                <HankoBadge v-if="m.rating > 0" class="br" :text="`★ ${m.rating.toFixed(1)}`" text-tone="accent-primary" />
              </div>
              <p class="sim-name" :class="{ dim: !matches[m.id] }">{{ m.title }}</p>
            </BentoCard>
          </BrutalistEntrance>
        </div>
      </section>

      <section v-else class="eps">
        <div v-if="!detail || !detail.seasons.length" class="empty t-mono">{{ t('series.no_episodes') }}</div>
        <template v-else>
          <div class="head"><h2 class="t-section">{{ t('series.seasons_and_episodes') }}</h2><TechCrosses :count="3" :opacity="0.2" /></div>
          <div class="seasons"><CategoryChip v-for="s in detail.seasons" :key="s" :label="`${t('series.season')} ${s}`" :selected="s === season" @press="season = s" /></div>
          <p v-if="!episodes.length" class="t-mono center">{{ t('series.no_episodes') }}</p>
          <BentoCard v-for="e in episodes" :key="e.id" padding="12px 16px" class="ep" @press="play(e)">
            <div class="ep-row">
              <span class="num" :class="{ w: isWatched(epId(e)), p: !isWatched(epId(e)) && progressOf(getProgress(epId(e))) > 0 }">{{ e.num }}</span>
              <div class="ep-main">
                <div class="ep-top"><span class="t-section ep-title" :style="{ color: isWatched(epId(e)) ? 'var(--text-muted)' : undefined }">{{ e.title.toUpperCase() }}</span>
                  <HankoBadge v-if="isWatched(epId(e))" text="VISTO" tone="status-live" text-tone="status-live" style="margin-left: 8px" />
                  <HankoBadge v-else-if="progressOf(getProgress(epId(e))) > 0" :text="`${Math.floor(progressOf(getProgress(epId(e))) * 100)}%`" tone="accent-cyan" text-tone="accent-cyan" style="margin-left: 8px" /></div>
                <p v-if="okDur(e.duration)" class="t-mono dur">[ DURAÇÃO: {{ e.duration }} ]</p>
                <div v-if="!isWatched(epId(e)) && progressOf(getProgress(epId(e))) > 0" class="pbar"><i :style="{ width: `${progressOf(getProgress(epId(e))) * 100}%` }" /></div>
              </div>
              <button class="ico" tabindex="-1" @click.stop="showToast(toggleWatched(epId(e)) ? 'MARCADO COMO VISTO.' : 'DESMARCADO COMO VISTO.')"><AppIcon :path="isWatched(epId(e)) ? mdiCheckCircle : mdiCheckCircleOutline" :size="22" :color="isWatched(epId(e)) ? 'var(--status-live)' : 'var(--text-muted)'" /></button>
              <AppIcon :path="mdiPlayCircle" :size="30" color="var(--accent-primary)" style="margin-left: 8px" />
            </div>
          </BentoCard>
        </template>
      </section>
    </main>
  </div>
</template>

<style scoped>
.screen { width: 100%; height: 100%; display: flex; flex-direction: column; }
.bar { display: flex; align-items: center; padding: 12px 16px; }
.ttl { flex: 1; margin-left: 4px; font-size: 16px; }
.load { display: flex; justify-content: center; margin-top: 80px; }
.body { flex: 1; overflow-y: auto; padding: 24px; }
.row { display: flex; align-items: flex-start; }
.poster-wrap { width: 140px; flex: none; margin-right: 20px; }
.poster { position: relative; width: 100%; height: 0; padding-bottom: 150%; border-radius: 14px; overflow: hidden; background: var(--surface-card); display: flex; align-items: center; justify-content: center; }
.poster img { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; }
.info { flex: 1; min-width: 0; }
.badges { display: flex; flex-wrap: wrap; }
.badges > * { margin: 0 8px 8px 0; }
.genre { color: var(--accent-cyan); margin-top: 6px; }
.plot { font-size: 12px; line-height: 1.4; }
.credit { color: var(--text-muted); font-size: 11px; margin-top: 10px; }
.clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tabs { display: flex; margin-top: 20px; }
.tabs > * { margin-right: 8px; }
.eps { margin-top: 16px; }
.sim-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(125px, 1fr)); grid-gap: 14px; margin-top: 14px; }
.sim-poster { position: relative; height: 0; padding-bottom: 150%; background: var(--surface-hover); }
.sim-poster img { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; }
.sim-poster > svg { position: absolute; left: 50%; top: 50%; margin: -16px 0 0 -16px; }
.tl { position: absolute; top: 6px; left: 6px; }
.br { position: absolute; bottom: 6px; right: 6px; background: rgba(0, 0, 0, 0.6) !important; }
.sim-name { padding: 8px; font-size: 11px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dim { color: var(--text-muted); }
.empty { padding: 16px; text-align: center; background: var(--surface-card); border: 1px solid var(--border-hairline); border-radius: 12px; }
.head { display: flex; justify-content: space-between; align-items: center; }
.seasons { display: flex; margin: 14px 0 20px; overflow-x: auto; padding: 4px 0; }
.seasons > * { flex: none; margin-right: 8px; }
.center { text-align: center; }
.ep { margin-bottom: 10px; }
.ep-row { display: flex; align-items: center; }
.num { width: 36px; height: 36px; flex: none; display: flex; align-items: center; justify-content: center; border-radius: 6px; border: 1px solid var(--border-hairline); background: var(--surface-hover); font: 500 13px var(--font-mono); color: var(--accent-primary); }
.num.w { background: rgba(var(--status-live-rgb), 0.15); border-color: rgba(var(--status-live-rgb), 0.5); color: var(--status-live); }
.num.p { background: rgba(var(--accent-primary-rgb), 0.15); border-color: rgba(var(--accent-primary-rgb), 0.6); }
.ep-main { flex: 1; min-width: 0; margin-left: 14px; }
.ep-top { display: flex; align-items: center; }
.ep-title { font-size: 13px; line-height: 1.2; }
.dur { font-size: 10px; margin-top: 2px; color: var(--accent-cyan); }
.pbar { margin-top: 4px; height: 2px; border-radius: 2px; background: var(--surface-card); overflow: hidden; }
.pbar i { display: block; height: 100%; background: var(--accent-primary); }
.ico { margin-left: 8px; display: flex; }
</style>
