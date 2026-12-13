<script setup lang="ts">
// watch_history_screen.dart (paisagem >= 960dp): grade 2 colunas, card 200 de altura
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { mdiClose, mdiInformationOutline, mdiMovieOutline, mdiMultimedia, mdiPlay, mdiTelevision } from '@mdi/js';
import { t } from '@/core/i18n';
import { clearHistory, isWatched, progressOf, removeHistory, watchHistory, type WatchHistoryItem } from '@/core/storage';
import { playback } from '@/core/playback';
import { selectedSeries, selectedVod } from '@/core/selection';
import { focusFirst } from '@/core/spatialNav';
import { showToast } from '@/core/toast';
import AppIcon from '@/components/AppIcon.vue';
import BentoCard from '@/components/BentoCard.vue';
import BrutalistButton from '@/components/BrutalistButton.vue';
import BrutalistEntrance from '@/components/BrutalistEntrance.vue';
import CategoryChip from '@/components/CategoryChip.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import ScreenHeader from '@/components/ScreenHeader.vue';
import TechCrosses from '@/components/TechCrosses.vue';

const nav = useRouter();
const tab = ref<'all' | 'vod' | 'series'>('all');
const confirm = ref(false);
const list = computed(() => watchHistory.value.filter((h) => tab.value === 'all' || h.type === tab.value));
onMounted(() => focusFirst());

const seen = (h: WatchHistoryItem) => isWatched(h.id) || progressOf(h) >= 0.93;
const title = (s: string) => { const u = s.toUpperCase(); return u.endsWith('.') ? u : `${u}.`; };
const remaining = (h: WatchHistoryItem) => Math.max(0, Math.round((h.durationMs - h.positionMs) / 60000));

function play(h: WatchHistoryItem) {
  playback.value = { url: h.streamUrl, title: h.title, subtitle: h.subtitle, mediaId: h.id, type: h.type, cover: h.cover, positionMs: seen(h) ? 0 : h.positionMs };
  nav.push('/watch');
}
function details(h: WatchHistoryItem) {
  const parts = h.id.split('_'); const n = Number(parts[1]);
  if (h.type === 'series') { selectedSeries.value = { id: n, name: h.title, cover: h.cover ?? '', rating: 0, categoryId: '' }; nav.push(`/series/${n}`); }
  else { selectedVod.value = { id: n, name: h.title, icon: h.cover ?? '', rating: 0, categoryId: '', ext: 'mp4' }; nav.push(`/vod/${n}`); }
}
function del(h: WatchHistoryItem) { removeHistory(h.id); showToast(t('history.item_deleted')); }
function clearAll() { clearHistory(); confirm.value = false; setTimeout(focusFirst, 0); }
</script>

<template>
  <div class="screen">
    <ScreenHeader :title="t('history.title')">
      <template #badge><HankoBadge :text="t('history.badge')" style="margin-left: 12px" /></template>
      <BrutalistButton v-if="watchHistory.length" :label="t('history.clear_all')" secondary :height="36" :font-size="11" style="margin-right: 12px" @press="confirm = true" />
    </ScreenHeader>
    <nav class="tabs">
      <CategoryChip :label="t('history.tab_all')" autofocus :selected="tab === 'all'" @press="tab = 'all'" />
      <CategoryChip :label="t('history.tab_movies')" :selected="tab === 'vod'" @press="tab = 'vod'" />
      <CategoryChip :label="t('history.tab_series')" :selected="tab === 'series'" @press="tab = 'series'" />
    </nav>
    <div v-if="!list.length" class="empty">
      <AppIcon :path="mdiMovieOutline" :size="54" color="var(--text-disabled)" />
      <h2 class="t-section" style="margin-top: 16px">{{ t('history.empty') }}</h2>
      <p class="t-body muted" style="margin: 8px 0 16px; text-align: center">{{ t('history.empty_desc') }}</p>
      <TechCrosses :count="5" :spacing="8" :opacity="0.3" />
    </div>
    <main v-else class="body">
      <div class="grid">
        <BrutalistEntrance v-for="(h, i) in list" :key="h.id" :index="i">
          <BentoCard padding="12px" :radius="12" :interactive="false" class="hc">
            <div class="row">
              <div class="cover"><img v-if="h.cover" :src="h.cover" alt="" /><AppIcon v-else :path="h.type === 'series' ? mdiMultimedia : mdiMovieOutline" :size="32" color="var(--text-disabled)" /></div>
              <div class="info">
                <div>
                  <div class="badges">
                    <HankoBadge :text="h.type === 'series' ? 'SÉRIE' : 'FILME'" :tone="h.type === 'series' ? 'accent-cyan' : 'accent-primary'" :text-tone="h.type === 'series' ? 'accent-cyan' : 'accent-primary'" />
                    <HankoBadge v-if="seen(h)" :text="t('history.watched_badge')" tone="status-live" text-tone="status-live" style="margin-left: 6px" />
                    <template v-else-if="progressOf(h) > 0">
                      <HankoBadge :text="`${Math.floor(progressOf(h) * 100)}%`" tone="accent-cyan" text-tone="accent-cyan" style="margin-left: 6px" />
                      <HankoBadge v-if="remaining(h) > 0" :text="`${remaining(h)}M RESTANTES`" tone="border-hairline" text-tone="text-muted" style="margin-left: 6px" />
                    </template>
                    <span class="sp" />
                    <button class="x" data-focusable :title="t('history.delete_button')" @click="del(h)"><AppIcon :path="mdiClose" :size="16" /></button>
                  </div>
                  <p class="t-section ttl">{{ title(h.title) }}</p>
                  <p v-if="h.subtitle" class="t-mono sub">{{ h.subtitle.toUpperCase() }}</p>
                  <div v-if="!seen(h) && progressOf(h) > 0" class="bar"><i :style="{ width: `${progressOf(h) * 100}%` }" /></div>
                </div>
                <div class="acts">
                  <BrutalistButton :autofocus="i === 0" :label="seen(h) ? t('history.watch_button') : t('history.resume_button')" :icon="mdiPlay" :height="38" :font-size="11" style="flex: 1; padding: 0 8px" @press="play(h)" />
                  <BrutalistButton :label="h.type === 'series' ? t('history.view_series_button') : 'DETALHES.'" :icon="h.type === 'series' ? mdiTelevision : mdiInformationOutline" secondary :height="38" :font-size="11" style="flex: 1; padding: 0 8px; margin-left: 8px" @press="details(h)" />
                </div>
              </div>
            </div>
          </BentoCard>
        </BrutalistEntrance>
      </div>
    </main>
    <ConfirmDialog v-if="confirm" :title="t('history.clear_confirm_title')" :message="t('history.clear_confirm_desc')" :cancel-label="t('common.cancel')" :confirm-label="t('history.confirm_delete')" @cancel="confirm = false" @confirm="clearAll" />
  </div>
</template>

<style scoped>
.screen { width: 100%; height: 100%; display: flex; flex-direction: column; }
.tabs { display: flex; align-items: center; height: 48px; padding: 6px 16px; background: var(--surface-card); border-bottom: 1px solid var(--border-hairline); }
.tabs > * { margin-right: 8px; }
.empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.body { flex: 1; overflow-y: auto; padding: 16px 24px; }
.grid { display: grid; grid-template-columns: repeat(2, 1fr); grid-column-gap: 16px; grid-row-gap: 14px; padding: 4px; }
.hc { height: 200px; }
.hc :deep(.content) { height: 100%; }
.row { display: flex; height: 100%; }
.cover { width: 88px; height: 132px; flex: none; border-radius: 8px; overflow: hidden; background: var(--surface-hover); display: flex; align-items: center; justify-content: center; }
.cover img { width: 100%; height: 100%; object-fit: cover; }
.info { flex: 1; min-width: 0; margin-left: 14px; display: flex; flex-direction: column; justify-content: space-between; }
.badges { display: flex; align-items: center; }
.sp { flex: 1; }
.x { padding: 4px; border-radius: 50%; border: 1px solid var(--border-hairline); background: rgba(var(--surface-card-rgb), 0.8); color: var(--text-muted); display: flex; }
.x:focus { border: 1.8px solid var(--accent-cyan); color: var(--accent-cyan); }
.ttl { font-size: 14px; line-height: 1.2; margin-top: 8px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sub { font-size: 11px; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bar { margin-top: 8px; height: 3px; border-radius: 2px; background: var(--surface-hover); overflow: hidden; }
.bar i { display: block; height: 100%; background: var(--accent-primary); }
.acts { display: flex; margin-top: 10px; }
</style>
