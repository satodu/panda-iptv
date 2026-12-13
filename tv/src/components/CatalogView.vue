<script setup lang="ts">
// vod_screen.dart e series_screen.dart (identicos em estrutura): topbar + busca + chips + grade de posters 0.63
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { mdiArrowLeft, mdiMagnify, mdiMovieOutline, mdiRefresh } from '@mdi/js';
import { t } from '@/core/i18n';
import { account } from '@/core/session';
import { getSeriesCategories, getSeriesList, getVodCategories, getVodStreams, type LiveCategory } from '@/core/xtream';
import { selectedSeries, selectedVod } from '@/core/selection';
import { setSeriesCatalog, setVodCatalog } from '@/core/catalog';
import { focusFirst } from '@/core/spatialNav';
import HankoLoader from './HankoLoader.vue';
import AppIcon from './AppIcon.vue';
import BentoCard from './BentoCard.vue';
import BrutalistEntrance from './BrutalistEntrance.vue';
import CategoryChip from './CategoryChip.vue';
import TechCrosses from './TechCrosses.vue';
import TopBarIconButton from './TopBarIconButton.vue';

const props = defineProps<{ kind: 'vod' | 'series' }>();
interface Card { id: number; name: string; img: string; year?: string; rating: number; categoryId: string; raw: unknown }

const router = useRouter();
const PAGE = 40;
const categories = ref<LiveCategory[]>([]);
const items = ref<Card[]>([]);
const selected = ref('all');
const query = ref('');
const shown = ref(PAGE);
const loading = ref(true);
const failed = ref(false);

const filtered = computed(() => { const q = query.value.trim().toLowerCase(); return q ? items.value.filter((i) => i.name.toLowerCase().includes(q)) : items.value; });
const visible = computed(() => filtered.value.slice(0, shown.value));
const title = (s: string) => { const u = s.toUpperCase(); return u.endsWith('.') ? u : `${u}.`; };
const badge = computed(() => (props.kind === 'vod' ? '[ VOD // HD ]' : '[ SÉRIE // ON DEMAND ]'));

async function load(cat: string) {
  if (!account.value) return;
  selected.value = cat; shown.value = PAGE; loading.value = true; failed.value = false;
  try {
    if (props.kind === 'vod') { const list = await getVodStreams(account.value, cat); if (cat === 'all') setVodCatalog(list); items.value = list.map((v) => ({ id: v.id, name: v.name, img: v.icon, year: v.year, rating: v.rating, categoryId: v.categoryId, raw: v })); }
    else { const list = await getSeriesList(account.value, cat); if (cat === 'all') setSeriesCatalog(list); items.value = list.map((s) => ({ id: s.id, name: s.name, img: s.cover, year: s.year, rating: s.rating, categoryId: s.categoryId, raw: s })); }
  } catch { failed.value = true; items.value = []; } finally { loading.value = false; }
}
async function init() {
  if (!account.value) return;
  try { categories.value = props.kind === 'vod' ? await getVodCategories(account.value) : await getSeriesCategories(account.value); } catch { failed.value = true; }
  await load('all');
  await nextTick(); focusFirst();
}
onMounted(init);

function open(c: Card) {
  if (props.kind === 'vod') { selectedVod.value = c.raw as never; router.push(`/vod/${c.id}`); }
  else { selectedSeries.value = c.raw as never; router.push(`/series/${c.id}`); }
}
</script>

<template>
  <div class="screen">
    <header class="bar">
      <TopBarIconButton :icon="mdiArrowLeft" title="Voltar" @press="router.back()" />
      <span class="t-title" style="font-size: 16px; margin-left: 4px">{{ t(`${kind}.title`) }}</span>
      <TechCrosses :count="3" :opacity="0.2" style="margin-left: 16px" />
      <span class="sp" />
      <TopBarIconButton :icon="mdiRefresh" :title="t('common.refresh')" @press="init" />
      <label class="search">
        <AppIcon :path="mdiMagnify" :size="18" color="var(--text-muted)" />
        <input v-model="query" data-focusable :placeholder="t(`${kind}.search_desktop_hint`)" @input="shown = PAGE" />
      </label>
    </header>
    <nav v-if="categories.length" class="cats">
      <CategoryChip label="TODOS" autofocus :selected="selected === 'all'" @press="load('all')" />
      <CategoryChip v-for="c in categories" :key="c.id" :label="c.name.toUpperCase()" :selected="selected === c.id" @press="load(c.id)" />
    </nav>
    <main class="body">
      <div v-if="loading" class="loader"><HankoLoader :label="t(kind === 'vod' ? 'loader.movies' : 'loader.series')" /></div>
      <p v-else-if="failed" class="center t-title" style="color: var(--status-error)">{{ t('common.error_loading') }}</p>
      <p v-else-if="!filtered.length" class="t-mono center" style="font-size: 13px">{{ t(`${kind}.empty`) }}</p>
      <div class="grid">
        <BrutalistEntrance v-for="(c, i) in visible" :key="c.id" :index="i">
          <BentoCard padding="0" class="poster-card" @press="open(c)">
            <div class="pc">
              <div class="art">
                <img v-if="c.img" :src="c.img" alt="" loading="lazy" />
                <AppIcon v-else :path="mdiMovieOutline" :size="36" color="var(--text-muted)" />
                <span v-if="c.year" class="pill l">{{ c.year }}</span>
                <span v-if="c.rating > 0" class="pill r">★ {{ c.rating.toFixed(1) }}</span>
              </div>
              <div class="meta"><p class="t-section name">{{ title(c.name) }}</p><p class="t-mono bdg">{{ badge }}</p></div>
            </div>
          </BentoCard>
        </BrutalistEntrance>
      </div>
      <div v-if="shown < filtered.length" class="more"><button class="chip-more t-mono" data-focusable @click="shown += PAGE">+ {{ filtered.length - shown }}</button></div>
    </main>
  </div>
</template>

<style scoped>
.screen { width: 100%; height: 100%; display: flex; flex-direction: column; }
.bar { display: flex; align-items: center; padding: 12px 20px; background: var(--surface-card); border-bottom: 1px solid var(--border-hairline); }
.sp { flex: 1; }
.search { display: flex; align-items: center; width: 240px; height: 38px; margin-left: 4px; padding: 0 12px; background: var(--surface-hover); border: 1px solid var(--border-hairline); border-radius: 8px; }
.search:focus-within { border-color: var(--accent-primary); }
.search input { flex: 1; min-width: 0; margin-left: 8px; background: none; border: 0; outline: none; font: 400 13px/1.4 var(--font-body); color: var(--text-primary); }
.search input::placeholder { font: 500 11px var(--font-mono); color: var(--text-disabled); }
.cats { display: flex; align-items: center; height: 52px; padding: 8px 16px; overflow-x: auto; background: var(--canvas); border-bottom: 1px solid var(--border-hairline); }
.cats > * { flex: none; margin-right: 8px; }
.body { flex: 1; overflow-y: auto; padding: 16px; }
.center { text-align: center; margin-top: 40px; }
.grid { display: grid; grid-template-columns: repeat(5, 1fr); grid-gap: 14px; padding: 4px; }
.poster-card { height: 0; padding-bottom: 158.7%; } /* childAspectRatio 0.63 */
.poster-card :deep(.content) { position: absolute; top: 0; left: 0; right: 0; bottom: 0; }
.pc { display: flex; flex-direction: column; height: 100%; }
.art { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; background: var(--surface-card); overflow: hidden; }
.art img { width: 100%; height: 100%; object-fit: cover; }
.pill { position: absolute; top: 6px; padding: 2px 6px; border-radius: 4px; background: rgba(0, 0, 0, 0.8); font: 700 10px/1.2 var(--font-mono); }
.pill.l { left: 6px; color: var(--text-primary); border: 1px solid rgba(126, 135, 144, 0.4); }
.pill.r { right: 6px; color: var(--accent-primary); font-weight: 500; border: 1px solid rgba(var(--accent-primary-rgb), 0.5); }
.meta { padding: 8px; }
.name { font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bdg { font-size: 9px; margin-top: 2px; }
.more { display: flex; justify-content: center; margin: 14px 0 4px; }
.chip-more { padding: 8px 20px; border-radius: 8px; border: 1px solid var(--border-hairline); background: var(--surface-card); color: var(--text-primary); }
.chip-more:focus { border: 2px solid var(--accent-cyan); color: var(--accent-cyan); }
.loader { display: flex; justify-content: center; padding: 60px 0; }
</style>
