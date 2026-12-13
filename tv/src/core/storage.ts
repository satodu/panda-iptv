// Equivalentes de lib/core/storage/*: favoritos, canais recentes, historico (localStorage).
import { ref } from 'vue';

function read<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* noop */ }
}

export interface FavoriteItem { id: string; title: string; type: 'live' | 'vod' | 'series'; cover?: string; genre?: string; rating?: number; streamUrl?: string; channelNumber?: string; addedAt: number }
export interface RecentChannel { streamId: number; name: string; streamIcon?: string; categoryName?: string; channelNumber?: string; streamUrl: string; lastWatched: number }
export interface WatchHistoryItem { id: string; title: string; subtitle?: string; type: 'vod' | 'series'; cover?: string; streamUrl: string; positionMs: number; durationMs: number; updatedAt: number }

export const favorites = ref<FavoriteItem[]>(read('panda_favorites', []));
export const recentChannels = ref<RecentChannel[]>(read('panda_recent_channels', []));
export const watchHistory = ref<WatchHistoryItem[]>(read('panda_watch_history', []));

export const isFavorite = (id: string) => favorites.value.some((f) => f.id === id);

export function removeFavorite(id: string) { favorites.value = favorites.value.filter((f) => f.id !== id); write('panda_favorites', favorites.value); }
export function clearHistory() { watchHistory.value = []; write('panda_watch_history', []); }

export function toggleFavorite(item: Omit<FavoriteItem, 'addedAt'>): boolean {
  const exists = isFavorite(item.id);
  favorites.value = exists ? favorites.value.filter((f) => f.id !== item.id) : [{ ...item, addedAt: Date.now() }, ...favorites.value];
  write('panda_favorites', favorites.value);
  return !exists;
}

export function recordChannelWatched(c: Omit<RecentChannel, 'lastWatched'>) {
  const rest = recentChannels.value.filter((r) => r.streamId !== c.streamId);
  recentChannels.value = [{ ...c, lastWatched: Date.now() }, ...rest].slice(0, 15);
  write('panda_recent_channels', recentChannels.value);
}

export function saveProgress(item: Omit<WatchHistoryItem, 'updatedAt'>) {
  const rest = watchHistory.value.filter((h) => h.id !== item.id);
  watchHistory.value = [{ ...item, updatedAt: Date.now() }, ...rest].slice(0, 50);
  write('panda_watch_history', watchHistory.value);
}

// ---------- Visto / progresso (watched_service.dart, watch_history_service.dart) ----------
export const watched = ref<string[]>(read('panda_watched', []));
export const isWatched = (id: string) => watched.value.includes(id);
export function toggleWatched(id: string): boolean {
  const now = !isWatched(id);
  watched.value = now ? [...watched.value, id] : watched.value.filter((w) => w !== id);
  write('panda_watched', watched.value);
  return now;
}
export const getProgress = (id: string) => watchHistory.value.find((h) => h.id === id);
export const progressOf = (h?: { positionMs: number; durationMs: number }) => (h && h.durationMs > 0 ? Math.min(1, h.positionMs / h.durationMs) : 0);
export function removeHistory(id: string) { watchHistory.value = watchHistory.value.filter((h) => h.id !== id); write('panda_watch_history', watchHistory.value); }
