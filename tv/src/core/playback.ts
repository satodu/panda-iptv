// Parametros de reproducao repassados ao player (equivale ao construtor de VideoPlayerScreen).
import { ref } from 'vue';
import type { LiveStream } from './xtream';

// Item de playlist de serie (playlist_item.dart): permite proximo/anterior e painel de episodios.
export interface PlaylistItem { url: string; title: string; subtitle?: string; mediaId: string }
export interface PlaybackRequest {
  url: string; title: string; subtitle?: string; mediaId: string; type: 'vod' | 'series'; cover?: string; positionMs: number;
  playlist?: PlaylistItem[]; index?: number;
}
export const playback = ref<PlaybackRequest | null>(null);

// Lista de canais da tela Ao Vivo, usada pelo zapping e pelo painel de canais do player.
export const liveQueue = ref<LiveStream[]>([]);
