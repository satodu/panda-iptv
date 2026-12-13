<script setup lang="ts">
// actor_detail_screen.dart: foto, dados, biografia e filmografia (TMDB) casada com o catalogo IPTV.
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { mdiAccount, mdiArrowLeft, mdiCalendar, mdiMapMarker, mdiMovieOutline } from '@mdi/js';
import { t } from '@/core/i18n';
import { account } from '@/core/session';
import { getActorDetail, type TmdbActorDetail, type TmdbMovie } from '@/core/tmdb';
import { findBestMatch, getVodCatalog } from '@/core/catalog';
import { selectedVod } from '@/core/selection';
import { focusFirst } from '@/core/spatialNav';
import { showToast } from '@/core/toast';
import type { VodItem } from '@/core/xtream';
import BrutalistSkeleton from '@/components/BrutalistSkeleton.vue';
import AppIcon from '@/components/AppIcon.vue';
import BentoCard from '@/components/BentoCard.vue';
import BrutalistEntrance from '@/components/BrutalistEntrance.vue';
import FocusableBlock from '@/components/FocusableBlock.vue';
import HankoBadge from '@/components/HankoBadge.vue';
import TechCrosses from '@/components/TechCrosses.vue';
import TopBarIconButton from '@/components/TopBarIconButton.vue';

const route = useRoute();
const nav = useRouter();
const id = Number(route.params.id);
const actor = ref<TmdbActorDetail | null>(null);
const loading = ref(true);
const matches = ref<Record<number, VodItem>>({});

const name = computed(() => { const u = (actor.value?.name || String(route.query.name ?? '')).toUpperCase(); return u.endsWith('.') ? u : `${u}.`; });
const photo = computed(() => actor.value?.photo || (route.query.photo ? String(route.query.photo) : undefined));
// Filmes da lista do usuario primeiro
const films = computed(() => { const f = (actor.value?.filmography ?? []).slice(0, 40); return [...f.filter((m) => matches.value[m.id]), ...f.filter((m) => !matches.value[m.id])]; });
const available = computed(() => Object.keys(matches.value).length);

onMounted(async () => {
  actor.value = (await getActorDetail(id)) ?? null;
  loading.value = false;
  setTimeout(focusFirst, 0);
  if (actor.value && account.value) {
    const catalog = await getVodCatalog(account.value);
    const m: Record<number, VodItem> = {};
    for (const f of actor.value.filmography.slice(0, 40)) { const hit = findBestMatch(f.title, f.releaseDate, catalog); if (hit) m[f.id] = hit; }
    matches.value = m;
  }
});

function open(m: TmdbMovie) {
  const hit = matches.value[m.id];
  if (!hit) { showToast(t('vod.not_in_list')); return; }
  selectedVod.value = hit;
  nav.push(`/vod/${hit.id}`);
}
</script>

<template>
  <div class="screen">
    <header class="bar">
      <TopBarIconButton :icon="mdiArrowLeft" :title="t('player.back')" @press="nav.back()" />
      <span class="t-title ttl">{{ t('actor.title') }}</span>
      <TechCrosses :count="3" :opacity="0.2" />
    </header>
    <main v-if="loading" class="body">
      <div class="row">
        <BrutalistSkeleton class="photo-wrap" width="200px" height="300px" :radius="14" />
        <div class="info">
          <BrutalistSkeleton width="140px" height="18px" :radius="4" />
          <BrutalistSkeleton width="220px" height="28px" :radius="6" style="margin-top: 12px" />
          <BrutalistSkeleton height="50px" :radius="6" style="margin-top: 12px" />
        </div>
      </div>
      <BrutalistSkeleton width="160px" height="22px" :radius="4" style="margin-top: 32px" />
      <div class="sk-row"><BrutalistSkeleton v-for="n in 6" :key="n" variant="movie" style="margin-right: 14px" /></div>
    </main>
    <main v-else class="body">
      <div class="row">
        <FocusableBlock class="photo-wrap">
          <div class="photo"><img v-if="photo" :src="photo" alt="" /><AppIcon v-else :path="mdiAccount" :size="56" color="var(--text-disabled)" /></div>
        </FocusableBlock>
        <section class="info">
          <HankoBadge text="TMDB" tone="accent-cyan" text-tone="accent-cyan" />
          <h1 class="t-display" style="margin-top: 12px">{{ name }}</h1>
          <p v-if="actor?.birthday" class="t-mono meta"><AppIcon :path="mdiCalendar" :size="14" /> {{ t('actor.born') }}: {{ actor.birthday }}</p>
          <p v-if="actor?.placeOfBirth" class="t-mono meta"><AppIcon :path="mdiMapMarker" :size="14" /> {{ t('actor.birthplace') }}: {{ actor.placeOfBirth }}</p>
          <FocusableBlock style="margin-top: 14px"><p class="t-body bio">{{ actor?.biography || t('actor.no_bio') }}</p></FocusableBlock>
        </section>
      </div>

      <section v-if="films.length" class="sect">
        <div class="sect-head">
          <span class="t-section sect-ttl">{{ t('actor.filmography') }}</span>
          <HankoBadge :text="`[ ${films.length} ]`" text-tone="accent-primary" style="margin-left: 8px" />
          <HankoBadge v-if="available" :text="`${t('actor.in_your_list')} ${available}`" tone="status-live" text-tone="status-live" style="margin-left: 8px" />
          <span class="sp" /><TechCrosses :count="3" :spacing="6" />
        </div>
        <div class="grid">
          <BrutalistEntrance v-for="(m, i) in films" :key="m.id" :index="i">
            <BentoCard padding="0" :radius="10" @press="open(m)">
              <div class="poster">
                <img v-if="m.poster" :src="m.poster" alt="" loading="lazy" />
                <AppIcon v-else :path="mdiMovieOutline" :size="32" color="var(--text-disabled)" />
                <HankoBadge v-if="matches[m.id]" class="tl" text="PLAY" tone="status-live" text-tone="status-live" />
                <HankoBadge v-if="m.rating > 0" class="br" :text="`★ ${m.rating.toFixed(1)}`" text-tone="accent-primary" />
              </div>
              <p class="f-name" :class="{ dim: !matches[m.id] }">{{ m.title }}</p>
            </BentoCard>
          </BrutalistEntrance>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.screen { width: 100%; height: 100%; display: flex; flex-direction: column; }
.bar { display: flex; align-items: center; padding: 12px 16px; }
.ttl { flex: 1; margin-left: 4px; font-size: 16px; }
.sk-row { display: flex; overflow: hidden; margin-top: 14px; }
.body { flex: 1; overflow-y: auto; padding: 24px; }
.row { display: flex; align-items: flex-start; }
.photo-wrap { width: 200px; flex: none; margin-right: 32px; }
.photo { position: relative; width: 100%; height: 0; padding-bottom: 150%; border-radius: 14px; overflow: hidden; background: var(--surface-card); display: flex; align-items: center; justify-content: center; }
.photo img { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; }
.info { flex: 1; min-width: 0; }
.meta { display: flex; align-items: center; margin-top: 6px; color: var(--text-muted); font-size: 12px; }
.meta > :first-child { margin-right: 6px; }
.bio { line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 8; -webkit-box-orient: vertical; overflow: hidden; }
.sect { margin-top: 32px; }
.sect-head { display: flex; align-items: center; margin-bottom: 14px; }
.sect-ttl { font-size: 16px; }
.sp { flex: 1; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(125px, 1fr)); grid-gap: 14px; }
.poster { position: relative; height: 0; padding-bottom: 150%; background: var(--surface-hover); }
.poster img { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; }
.poster > svg { position: absolute; left: 50%; top: 50%; margin: -16px 0 0 -16px; }
.tl { position: absolute; top: 6px; left: 6px; }
.br { position: absolute; bottom: 6px; right: 6px; background: rgba(0, 0, 0, 0.6) !important; }
.f-name { padding: 8px; font-size: 11px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dim { color: var(--text-muted); }
</style>
