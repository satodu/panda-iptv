<script setup lang="ts">
// features/dashboard/dashboard_screen.dart (layout paisagem)
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { mdiTelevisionPlay, mdiMovieOpen, mdiMultimedia, mdiStar, mdiPlay, mdiClose } from '@mdi/js';
import { t } from '@/core/i18n';
import { focusFirst } from '@/core/spatialNav';
import { recentChannels, watchHistory, type WatchHistoryItem } from '@/core/storage';
import { playback } from '@/core/playback';
import { liveStreamUrl } from '@/core/xtream';
import { account } from '@/core/session';
import AppIcon from '@/components/AppIcon.vue';
import BentoCard from '@/components/BentoCard.vue';
import BentoCardBackground from '@/components/BentoCardBackground.vue';
import BrutalistEntrance from '@/components/BrutalistEntrance.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import TechCrosses from '@/components/TechCrosses.vue';
import TopBar from '@/components/TopBar.vue';

const nav = useRouter();
onMounted(() => focusFirst());
const go = (p: string) => { nav.push(p); };
function resume(it: WatchHistoryItem) { playback.value = { url: it.streamUrl, title: it.title, subtitle: it.subtitle, mediaId: it.id, type: it.type, cover: it.cover, positionMs: it.positionMs }; nav.push('/watch'); }

const cards = computed(() => [
  { title: t('dashboard.live_title'), subtitle: t('dashboard.live_subtitle'), badge: t('dashboard.live_badge'), icon: mdiTelevisionPlay, tone: 'accent-primary', kanji: '生放送', mark: '生', tag: 'SYS // 01.LIVE [ 24H ]', to: '/live' },
  { title: t('dashboard.movies_title'), subtitle: t('dashboard.movies_subtitle'), badge: t('dashboard.movies_badge'), icon: mdiMovieOpen, tone: 'accent-cyan', kanji: '映画', mark: '映', tag: 'VOD // 4K.CINEMA [ 2160P ]', to: '/vod' },
  { title: t('dashboard.series_title'), subtitle: t('dashboard.series_subtitle'), badge: t('dashboard.series_badge'), icon: mdiMultimedia, tone: 'text-primary', kanji: '連載', mark: '連', tag: 'SERIES // EP.RUN [ ON-DEMAND ]', to: '/series' },
  { title: t('dashboard.favorites_title'), subtitle: t('dashboard.favorites_subtitle'), badge: t('dashboard.favorites_badge'), icon: mdiStar, tone: 'status-live', kanji: '保存', mark: '星', tag: 'FAV // PIN.SAV [ QUICK ]', to: '/favorites' },
]);

const continueItems = computed(() => watchHistory.value.filter((i) => i.durationMs <= 0 || i.positionMs / i.durationMs < 0.93));
const title = (s: string) => { const u = s.toUpperCase(); return u.endsWith('.') ? u : `${u}.`; };
const pct = (i: { positionMs: number; durationMs: number }) => (i.durationMs > 0 ? Math.min(1, i.positionMs / i.durationMs) : 0);

function playRecent(id: number) { nav.push({ path: `/player/${id}`, query: { name: recentChannels.value.find((r) => r.streamId === id)?.name } }); }
function removeHistory(id: string) { watchHistory.value = watchHistory.value.filter((h) => h.id !== id); }
void account; void liveStreamUrl;
</script>

<template>
  <div class="screen">
    <TopBar />
    <div class="scroll">
      <BentoCard padding="24px" :interactive="false" class="hero">
        <template #background><BentoCardBackground tone="accent-primary" watermark-kanji="熊猫" technical-tag="PANDA.IPTV // CORE.HUB [ 1080P ]" /></template>
        <div class="hero-row">
          <div class="grow">
            <HankoBadge text="CENTRAL DE MÍDIA // HUB" is-live />
            <h1 class="t-display" style="margin-top: 10px">{{ t('dashboard.welcome_title') }}</h1>
            <p class="t-body muted" style="margin-top: 6px">{{ t('dashboard.welcome_subtitle') }}</p>
          </div>
          <div class="logo-col">
            <img src="/logo.png" width="58" height="58" alt="" />
            <span class="t-jp" style="font-size: 18px; text-align: center; margin-top: 8px">放送<br />中心</span>
          </div>
        </div>
      </BentoCard>

      <section v-if="continueItems.length" class="sec">
        <div class="sec-head">
          <div class="inline"><h2 class="t-section">{{ t('dashboard.continue_watching_title') }}</h2><HankoBadge :text="`[ ${continueItems.length} ]`" text-tone="accent-primary" style="margin-left: 10px" /></div>
          <TechCrosses :count="3" :spacing="6" />
        </div>
        <div class="hlist">
          <BrutalistEntrance v-for="(it, i) in continueItems" :key="it.id" :index="i" class="hitem">
            <BentoCard padding="0" :radius="12" style="width: 320px; height: 180px" @press="resume(it)">
              <div class="cw">
                <div class="poster"><img v-if="it.cover" :src="it.cover" alt="" /><i class="play"><AppIcon :path="mdiPlay" :size="14" color="#fff" /></i></div>
                <div class="info">
                  <div class="cw-top"><HankoBadge :text="it.type === 'series' ? 'SÉRIE' : 'FILME'" :tone="it.type === 'series' ? 'accent-cyan' : 'accent-primary'" :text-tone="it.type === 'series' ? 'accent-cyan' : 'accent-primary'" />
                    <button class="x" data-focusable @click.stop="removeHistory(it.id)"><AppIcon :path="mdiClose" :size="14" /></button></div>
                  <div><p class="t-title cw-title">{{ title(it.title) }}</p><p v-if="it.subtitle" class="t-mono" style="font-size: 10px; color: var(--accent-cyan); margin-top: 3px">{{ it.subtitle.toUpperCase() }}</p></div>
                  <div><div class="inline sb"><span class="t-mono" style="font-size: 9px">[ {{ Math.floor(pct(it) * 100) }}% ]</span><TechCrosses :count="2" :spacing="3" /></div>
                    <div class="bar"><i :style="{ width: `${pct(it) * 100}%` }" /></div></div>
                </div>
              </div>
            </BentoCard>
          </BrutalistEntrance>
        </div>
      </section>

      <section v-if="recentChannels.length" class="sec">
        <div class="sec-head">
          <div class="inline"><h2 class="t-section">{{ t('dashboard.recent_channels_title') }}</h2><HankoBadge :text="`[ ${recentChannels.length} ]`" tone="status-live" text-tone="status-live" style="margin-left: 10px" /></div>
          <TechCrosses :count="3" :spacing="6" />
        </div>
        <div class="hlist">
          <BrutalistEntrance v-for="(c, i) in recentChannels" :key="c.streamId" :index="i" class="hitem">
            <BentoCard padding="0" :radius="12" style="width: 200px; height: 160px" @press="playRecent(c.streamId)">
              <div class="rc">
                <div class="rc-logo"><img v-if="c.streamIcon" :src="c.streamIcon" alt="" /><AppIcon v-else :path="mdiTelevisionPlay" :size="32" color="var(--text-muted)" /></div>
                <div class="rc-foot"><span class="t-mono rc-name">{{ title(c.name) }}</span><i class="live-dot" /></div>
              </div>
            </BentoCard>
          </BrutalistEntrance>
        </div>
      </section>

      <div class="sec-head" style="margin: 24px 0 14px"><h2 class="t-section">{{ t('dashboard.nav_section') }}</h2><TechCrosses :count="4" :spacing="8" /></div>
      <div class="bento-grid">
        <BrutalistEntrance v-for="(c, i) in cards" :key="c.to" :index="i">
          <BentoCard class="bento-item" @press="go(c.to)">
            <template #background><BentoCardBackground :tone="c.tone" :watermark-kanji="c.mark" :technical-tag="c.tag" /></template>
            <div class="bi">
              <div class="bi-top">
                <span class="ico" :style="{ color: `var(--${c.tone})`, background: `rgba(var(--${c.tone}-rgb), 0.12)`, borderColor: `rgba(var(--${c.tone}-rgb), 0.35)` }"><AppIcon :path="c.icon" :size="22" /></span>
                <span class="inline"><HankoBadge :text="c.badge" :tone="c.tone" /><span class="t-jp" style="font-size: 14px; margin-left: 8px">{{ c.kanji }}</span></span>
              </div>
              <div><p class="t-section" style="font-size: 15px">{{ c.title }}</p><p class="t-mono bi-sub">{{ c.subtitle }}</p></div>
            </div>
          </BentoCard>
        </BrutalistEntrance>
      </div>
      <p class="t-mono foot disabled">{{ t('dashboard.footer') }}</p>
    </div>
  </div>
</template>

<style scoped>
.screen { width: 100%; height: 100%; display: flex; flex-direction: column; }
.scroll { flex: 1; overflow-y: auto; padding: 16px 24px; }
.hero-row { display: flex; align-items: center; }
.grow { flex: 1; }
.logo-col { display: flex; flex-direction: column; align-items: center; margin-left: 12px; }
.logo-col img { border-radius: 10px; object-fit: cover; }
.sec { margin-top: 24px; }
.sec-head { display: flex; justify-content: space-between; align-items: center; }
.inline { display: inline-flex; align-items: center; }
.sb { width: 100%; justify-content: space-between; }
.hlist { display: flex; margin-top: 14px; padding: 6px 0 10px; overflow-x: auto; overflow-y: visible; }
.hitem { flex: none; margin-right: 16px; }
.cw { position: relative; display: flex; width: 100%; height: 100%; padding: 12px; background: rgba(0, 0, 0, 0.88); }
.poster { position: relative; width: 95px; flex: none; border-radius: 8px; border: 1.2px solid rgba(var(--accent-primary-rgb), 0.5); background: var(--surface-hover); overflow: hidden; box-shadow: 0 3px 10px rgba(0, 0, 0, 0.6); }
.poster img { width: 100%; height: 100%; object-fit: cover; }
.play { position: absolute; right: 6px; bottom: 6px; padding: 5px; border-radius: 50%; background: rgba(var(--accent-primary-rgb), 0.95); display: flex; }
.info { flex: 1; min-width: 0; margin-left: 12px; display: flex; flex-direction: column; justify-content: space-between; }
.cw-top { display: flex; justify-content: space-between; align-items: flex-start; }
.x { padding: 4px; border-radius: 50%; border: 1px solid var(--border-hairline); background: rgba(var(--surface-card-rgb), 0.8); color: var(--text-muted); display: flex; }
.x:focus { border-color: var(--accent-cyan); color: var(--accent-cyan); }
.cw-title { font-size: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.bar { margin-top: 4px; height: 3.5px; border-radius: 2px; background: rgba(255, 255, 255, 0.15); overflow: hidden; }
.bar i { display: block; height: 100%; background: var(--accent-primary); }
.rc { display: flex; flex-direction: column; height: 100%; }
.rc-logo { flex: 1; display: flex; align-items: center; justify-content: center; padding: 12px; min-height: 0; }
.rc-logo img { max-width: 100%; max-height: 100%; object-fit: contain; }
.rc-foot { display: flex; align-items: center; padding: 6px 8px; background: var(--surface-hover); border-top: 1px solid var(--border-hairline); }
.rc-name { flex: 1; min-width: 0; font-size: 11px; font-weight: 700; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.live-dot { width: 6px; height: 6px; margin-left: 4px; border-radius: 50%; background: var(--status-live); }
.bento-grid { display: grid; grid-template-columns: repeat(4, 1fr); grid-gap: 16px; }
.bento-item { height: 0; padding-bottom: 80%; } /* childAspectRatio 1.25 */
.bento-item :deep(.content) { position: absolute; top: 0; left: 0; right: 0; bottom: 0; }
.bi { height: 100%; display: flex; flex-direction: column; justify-content: space-between; }
.bi-top { display: flex; justify-content: space-between; align-items: flex-start; }
.ico { padding: 9px; border-radius: 10px; border: 1px solid; display: inline-flex; }
.bi-sub { font-size: 11px; margin-top: 3px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.foot { margin-top: 28px; text-align: center; font-size: 10px; }
</style>
