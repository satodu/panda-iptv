<script setup lang="ts">
// favorites_screen.dart: abas Todos/Ao vivo/Filmes/Series + grade 0.65
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { mdiClose, mdiMovieOutline, mdiStarOutline, mdiTelevisionPlay, mdiMultimedia } from '@mdi/js';
import { favorites, removeFavorite, recordChannelWatched, type FavoriteItem } from '@/core/storage';
import { account } from '@/core/session';
import { liveStreamUrl } from '@/core/xtream';
import { selectedSeries, selectedVod } from '@/core/selection';
import { focusFirst } from '@/core/spatialNav';
import { showToast } from '@/core/toast';
import AppIcon from '@/components/AppIcon.vue';
import BentoCard from '@/components/BentoCard.vue';
import BrutalistEntrance from '@/components/BrutalistEntrance.vue';
import CategoryChip from '@/components/CategoryChip.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import ScreenHeader from '@/components/ScreenHeader.vue';
import TechCrosses from '@/components/TechCrosses.vue';

const nav = useRouter();
const filter = ref<'ALL' | FavoriteItem['type']>('ALL');
const tabs = [{ k: 'ALL', l: 'TODOS.' }, { k: 'live', l: 'AO VIVO.' }, { k: 'vod', l: 'FILMES.' }, { k: 'series', l: 'SÉRIES.' }] as const;
const list = computed(() => favorites.value.filter((f) => filter.value === 'ALL' || f.type === filter.value));
onMounted(() => focusFirst());

const tone = (t: string) => (t === 'live' ? 'status-live' : t === 'series' ? 'accent-cyan' : 'accent-primary');
const label = (t: string) => (t === 'live' ? 'AO VIVO' : t === 'series' ? 'SÉRIE' : 'FILME');
const icon = (t: string) => (t === 'live' ? mdiTelevisionPlay : t === 'series' ? mdiMultimedia : mdiMovieOutline);

function open(f: FavoriteItem) {
  const n = Number(f.id.split('_')[1]);
  if (f.type === 'live') {
    if (account.value) recordChannelWatched({ streamId: n, name: f.title, streamIcon: f.cover, categoryName: f.genre, streamUrl: liveStreamUrl(account.value, n) });
    nav.push({ path: `/player/${n}`, query: { name: f.title } });
  } else if (f.type === 'vod') {
    selectedVod.value = { id: n, name: f.title, icon: f.cover ?? '', rating: f.rating ?? 0, categoryId: '', ext: 'mp4' }; nav.push(`/vod/${n}`);
  } else {
    selectedSeries.value = { id: n, name: f.title, cover: f.cover ?? '', rating: f.rating ?? 0, categoryId: '' }; nav.push(`/series/${n}`);
  }
}
function remove(f: FavoriteItem) { removeFavorite(f.id); showToast(`${f.title} REMOVIDO DOS FAVORITOS.`); }
</script>

<template>
  <div class="screen">
    <ScreenHeader title="MEUS FAVORITOS.">
      <template #badge><HankoBadge :text="`[ ${favorites.length} ]`" tone="status-live" text-tone="status-live" style="margin-left: 10px" /></template>
    </ScreenHeader>
    <nav class="tabs"><CategoryChip v-for="(tb, i) in tabs" :key="tb.k" :label="tb.l" :autofocus="i === 0" :selected="filter === tb.k" @press="filter = tb.k" /></nav>
    <div v-if="!list.length" class="empty">
      <i class="ring"><AppIcon :path="mdiStarOutline" :size="54" color="var(--text-disabled)" /></i>
      <h2 class="t-section" style="margin-top: 20px">NENHUM FAVORITO SALVO.</h2>
      <p class="t-body muted" style="margin: 8px 0 20px; text-align: center">Adicione filmes e séries aos favoritos tocando no ícone de estrela nas telas de detalhes.</p>
      <TechCrosses :count="5" :spacing="8" :opacity="0.3" />
    </div>
    <main v-else class="body">
      <div class="grid">
        <BrutalistEntrance v-for="(f, i) in list" :key="f.id" :index="i">
          <BentoCard padding="0" class="fcard" @press="open(f)">
            <div class="fc">
              <div class="art">
                <img v-if="f.cover" :src="f.cover" alt="" :style="{ objectFit: f.type === 'live' ? 'contain' : 'cover' }" />
                <AppIcon v-else :path="icon(f.type)" :size="40" color="var(--text-disabled)" />
                <i class="shade" />
                <HankoBadge class="bt" :text="label(f.type)" :tone="tone(f.type)" :text-tone="tone(f.type)" />
                <button class="rm" tabindex="-1" @click.stop="remove(f)"><AppIcon :path="mdiClose" :size="14" /></button>
                <HankoBadge v-if="f.rating && f.rating > 0" class="br" :text="`★ ${f.rating.toFixed(1)}`" text-tone="accent-primary" />
              </div>
              <div class="meta"><p class="t-title mt">{{ f.title }}</p><p class="t-mono sub">{{ f.genre ?? (f.type === 'live' ? 'CANAL AO VIVO' : label(f.type)) }}</p></div>
            </div>
          </BentoCard>
        </BrutalistEntrance>
      </div>
    </main>
  </div>
</template>

<style scoped>
.screen { width: 100%; height: 100%; display: flex; flex-direction: column; }
.tabs { display: flex; align-items: center; height: 48px; padding: 6px 16px; background: var(--surface-card); border-bottom: 1px solid var(--border-hairline); }
.tabs > * { margin-right: 8px; }
.empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 32px; }
.ring { padding: 20px; border-radius: 50%; background: var(--surface-card); border: 1px solid var(--border-hairline); display: flex; }
.body { flex: 1; overflow-y: auto; padding: 16px; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); grid-gap: 14px; padding: 4px; }
.fcard { height: 0; padding-bottom: 153.8%; } /* 0.65 */
.fcard :deep(.content) { position: absolute; top: 0; left: 0; right: 0; bottom: 0; }
.fc { display: flex; flex-direction: column; height: 100%; }
.art { position: relative; flex: 1; min-height: 0; background: var(--surface-card); display: flex; align-items: center; justify-content: center; overflow: hidden; }
.art img { width: 100%; height: 100%; }
.shade { position: absolute; top: 0; left: 0; right: 0; height: 50px; background: linear-gradient(rgba(0, 0, 0, 0.7), transparent); }
.bt { position: absolute; top: 8px; left: 8px; }
.br { position: absolute; bottom: 8px; right: 8px; }
.rm { position: absolute; top: 8px; right: 8px; padding: 5px; border-radius: 50%; border: 1px solid var(--border-hairline); background: rgba(var(--surface-card-rgb), 0.85); color: var(--text-muted); display: flex; }
.meta { padding: 10px; }
.mt { font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sub { font-size: 10px; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
