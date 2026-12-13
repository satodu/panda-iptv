<script setup lang="ts">
// features/live/presentation/live_screen.dart (paisagem): topbar + chips de categoria + grade 1.15
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { mdiArrowLeft, mdiMagnify, mdiRefresh, mdiStar, mdiStarOutline, mdiTelevisionPlay } from '@mdi/js';
import { t } from '@/core/i18n';
import { account } from '@/core/session';
import { liveQueue } from '@/core/playback';
import { getLiveCategories, getLiveStreams, liveStreamUrl, type LiveCategory, type LiveStream } from '@/core/xtream';
import { focusFirst } from '@/core/spatialNav';
import { favorites, isFavorite, recordChannelWatched, toggleFavorite } from '@/core/storage';
import { showToast } from '@/core/toast';
import HankoLoader from '@/components/HankoLoader.vue';
import AppIcon from '@/components/AppIcon.vue';
import BentoCard from '@/components/BentoCard.vue';
import BrutalistEntrance from '@/components/BrutalistEntrance.vue';
import CategoryChip from '@/components/CategoryChip.vue';
import TechCrosses from '@/components/TechCrosses.vue';
import TopBarIconButton from '@/components/TopBarIconButton.vue';

const router = useRouter();
const PAGE = 60;
const categories = ref<LiveCategory[]>([]);
const streams = ref<LiveStream[]>([]);
const selected = ref('all');
const query = ref('');
const shown = ref(PAGE);
const loading = ref(true);
const failed = ref(false);

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return q ? streams.value.filter((s) => s.name.toLowerCase().includes(q)) : streams.value;
});
const visible = computed(() => filtered.value.slice(0, shown.value));

const resolutionTag = (n: string) => { const u = n.toUpperCase(); return u.includes('4K') || u.includes('UHD') ? '4K' : u.includes('FHD') || u.includes('1080') ? 'FHD' : u.includes('HD') || u.includes('720') ? 'HD' : u.includes('SD') || u.includes('480') ? 'SD' : 'LIVE'; };
const catName = (id: string) => categories.value.find((c) => c.id === id)?.name;
const title = (s: string) => { const u = s.toUpperCase(); return u.endsWith('.') ? u : `${u}.`; };
const num = (i: number) => `#${String(i + 1).padStart(3, '0')}`;

async function loadStreams(cat: string) {
  if (!account.value) return;
  selected.value = cat; shown.value = PAGE; loading.value = true; failed.value = false;
  try { streams.value = await getLiveStreams(account.value, cat); } catch { failed.value = true; streams.value = []; } finally { loading.value = false; }
}
async function init() {
  if (!account.value) return;
  try { categories.value = await getLiveCategories(account.value); } catch { failed.value = true; }
  await loadStreams('all');
  await nextTick(); focusFirst();
}
onMounted(init);

function play(s: LiveStream) {
  if (!account.value) return;
  recordChannelWatched({ streamId: s.id, name: s.name, streamIcon: s.icon, categoryName: catName(s.categoryId), streamUrl: liveStreamUrl(account.value, s.id) });
  liveQueue.value = filtered.value;
  router.push({ path: `/player/${s.id}`, query: { name: s.name } });
}
function fav(s: LiveStream, i: number) {
  const now = toggleFavorite({ id: `live_${s.id}`, title: s.name, type: 'live', cover: s.icon, genre: catName(s.categoryId), streamUrl: account.value ? liveStreamUrl(account.value, s.id) : '', channelNumber: num(i) });
  showToast(now ? t('live.fav_added') : t('live.fav_removed'));
}
void favorites;
</script>

<template>
  <div class="screen">
    <header class="bar">
      <TopBarIconButton :icon="mdiArrowLeft" title="Voltar" @press="router.back()" />
      <span class="t-title" style="font-size: 16px; margin-left: 4px">{{ t('live.title') }}</span>
      <TechCrosses :count="3" :opacity="0.2" style="margin-left: 16px" />
      <span class="sp" />
      <TopBarIconButton :icon="mdiRefresh" :title="t('common.refresh')" @press="init" />
      <label class="search">
        <AppIcon :path="mdiMagnify" :size="18" color="var(--text-muted)" />
        <input v-model="query" data-focusable :placeholder="t('live.search_desktop_hint')" @input="shown = PAGE" />
      </label>
    </header>
    <nav v-if="categories.length" class="cats">
      <CategoryChip :label="t('common.all')" autofocus :selected="selected === 'all'" @press="loadStreams('all')" />
      <CategoryChip v-for="c in categories" :key="c.id" :label="c.name.toUpperCase()" :selected="selected === c.id" @press="loadStreams(c.id)" />
    </nav>
    <main class="body">
      <div v-if="loading" class="loader"><HankoLoader :label="t('loader.channels')" /></div>
      <p v-else-if="failed" class="center t-title" style="color: var(--status-error)">{{ t('common.error_loading') }}</p>
      <p v-else-if="!filtered.length" class="t-mono center" style="font-size: 13px">{{ t('live.empty') }}</p>
      <div class="grid">
        <BrutalistEntrance v-for="(s, i) in visible" :key="s.id" :index="i">
          <BentoCard padding="0" class="ch" @press="play(s)">
            <div class="ch-in">
              <div class="logo">
                <img v-if="s.icon" :src="s.icon" alt="" loading="lazy" />
                <AppIcon v-else :path="mdiTelevisionPlay" :size="32" color="var(--text-muted)" />
                <span class="tag l">{{ num(i) }}</span>
                <span class="tags r">
                  <span class="tag" :style="{ borderColor: resolutionTag(s.name) === '4K' ? 'var(--status-live)' : 'rgba(var(--accent-primary-rgb), 0.6)', color: resolutionTag(s.name) === '4K' ? 'var(--status-live)' : 'var(--accent-cyan)' }">{{ resolutionTag(s.name) }}</span>
                  <button class="tag fav" :style="{ borderColor: isFavorite(`live_${s.id}`) ? 'var(--status-live)' : undefined }" @click.stop="fav(s, i)">
                    <AppIcon :path="isFavorite(`live_${s.id}`) ? mdiStar : mdiStarOutline" :size="13" :color="isFavorite(`live_${s.id}`) ? 'var(--status-live)' : 'var(--text-muted)'" />
                  </button>
                </span>
              </div>
              <div class="foot"><span class="t-mono name">{{ title(s.name) }}</span><i class="live-dot" /></div>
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
.ch { height: 0; padding-bottom: 86.9%; } /* childAspectRatio 1.15 */
.ch :deep(.content) { position: absolute; top: 0; left: 0; right: 0; bottom: 0; }
.ch-in { display: flex; flex-direction: column; height: 100%; }
.logo { position: relative; flex: 1; min-height: 0; padding: 12px; display: flex; align-items: center; justify-content: center; background: var(--surface-card); }
.logo img { max-width: 100%; max-height: 100%; object-fit: contain; }
.tag { position: absolute; padding: 2px 5px; border-radius: 4px; border: 1px solid var(--border-hairline); background: rgba(0, 0, 0, 0.8); font: 700 9px/1.2 var(--font-mono); color: var(--text-primary); }
.tag.l { top: 6px; left: 6px; }
.tags { position: absolute; top: 6px; right: 6px; display: flex; }
.tags .tag { position: static; }
.tags .fav { margin-left: 4px; padding: 2px; display: flex; }
.foot { display: flex; align-items: center; padding: 6px 8px; background: var(--surface-hover); border-top: 1px solid var(--border-hairline); }
.name { flex: 1; min-width: 0; font-size: 11px; font-weight: 700; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.live-dot { width: 6px; height: 6px; margin-left: 4px; border-radius: 50%; background: var(--status-live); }
.more { display: flex; justify-content: center; margin: 14px 0 4px; }
.chip-more { padding: 8px 20px; border-radius: 8px; border: 1px solid var(--border-hairline); background: var(--surface-card); color: var(--text-primary); }
.chip-more:focus { border: 2px solid var(--accent-cyan); color: var(--accent-cyan); }
.loader { display: flex; justify-content: center; padding: 60px 0; }
</style>
