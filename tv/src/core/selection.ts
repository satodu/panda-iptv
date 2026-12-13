// Item escolhido na grade, repassado para a tela de detalhes (equivale a passar `item:` no construtor Flutter).
import { ref } from 'vue';
import type { SeriesItem, VodItem } from './xtream';
export const selectedVod = ref<VodItem | null>(null);
export const selectedSeries = ref<SeriesItem | null>(null);
