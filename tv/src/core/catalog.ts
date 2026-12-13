// Caches de catalogo (VodProvider.allCachedMovies, SeriesProvider, LiveProvider) + vod_matcher.dart.
import type { Account, LiveCategory, LiveStream, SeriesItem, VodItem } from './xtream';
import { getLiveCategories, getLiveStreams, getSeriesList, getVodStreams } from './xtream';

// Um carregamento por vez; falha nao fica em cache
function cached<T>(load: (a: Account) => Promise<T>, empty: T) {
  let value: T | null = null;
  let pending: Promise<T> | null = null;
  return {
    set(v: T) { value = v; },
    get(a: Account): Promise<T> {
      if (value) return Promise.resolve(value);
      if (!pending) pending = load(a).then((r) => { value = r; return r; }).catch(() => empty).finally(() => { pending = null; });
      return pending;
    },
  };
}

const vod = cached<VodItem[]>((a) => getVodStreams(a), []);
const series = cached<SeriesItem[]>((a) => getSeriesList(a), []);
const live = cached<{ categories: LiveCategory[]; streams: LiveStream[] }>(async (a) => {
  const [categories, streams] = await Promise.all([getLiveCategories(a), getLiveStreams(a)]);
  return { categories, streams };
}, { categories: [], streams: [] });

export const setVodCatalog = vod.set;
export const getVodCatalog = vod.get;
export const setSeriesCatalog = series.set;
export const getSeriesCatalog = series.get;
export const getLiveCatalog = live.get;

const TAGS = /(\[[^\]]*\]|\([^)]*\)|4k|uhd|fhd|hd|1080p|720p|dublado|legendado|dub|leg|dual|nacional)/gi;
const YEAR = /\b(19\d\d|20\d\d)\b/;
const STOP = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'por', 'pelo', 'pela', 'pelos', 'pelas', 'para', 'com', 'sem', 'e', 'ou', 'the', 'an', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'with']);

export function cleanTitle(raw: string): string {
  return raw.replace(TAGS, ' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
const yearOf = (s?: string) => { const m = s?.match(YEAR); return m ? Number(m[1]) : undefined; };

interface Matchable { name: string; year?: string }
interface Indexed<T extends Matchable> { item: T; clean: string; tokens: Set<string>; year?: number }
const indexes = new WeakMap<Matchable[], Indexed<Matchable>[]>();
function index<T extends Matchable>(catalog: T[]): Indexed<T>[] {
  let list = indexes.get(catalog) as Indexed<T>[] | undefined;
  if (!list) { list = catalog.map((item) => { const clean = cleanTitle(item.name); return { item, clean, tokens: new Set(clean.split(' ').filter(Boolean)), year: yearOf(item.year) ?? yearOf(item.name) }; }); indexes.set(catalog, list as Indexed<Matchable>[]); }
  return list;
}

// Mesmo algoritmo de VodMatcher.findBestMatch: exato > 75% das palavras + bonus de ano.
export function findBestMatch<T extends Matchable>(title: string, releaseDate: string | undefined, catalog: T[]): T | undefined {
  const cleanTmdb = cleanTitle(title);
  if (!cleanTmdb) return undefined;
  const year = yearOf(releaseDate);
  const tokens = cleanTmdb.split(' ').filter(Boolean);
  const sig = tokens.length > 1 ? tokens.filter((t) => !STOP.has(t) && t.length > 1) : tokens;
  const eff = sig.length ? sig : tokens;
  const short = cleanTmdb.length <= 3 || (tokens.length === 1 && tokens[0].length <= 3);
  let best: T | undefined;
  let bestScore = 0;
  for (const c of index(catalog)) {
    if (!c.clean) continue;
    if (c.clean === cleanTmdb) {
      if (year && c.year && year === c.year) return c.item;
      if (bestScore < 95) { bestScore = 95; best = c.item; }
      continue;
    }
    if (short) continue;
    const hit = eff.filter((t) => c.tokens.has(t)).length;
    const ratio = hit / eff.length;
    if (ratio < 0.75) continue;
    let score = ratio * 70 + (hit === eff.length ? 15 : 0);
    if (year && c.year) score += year === c.year ? 15 : Math.abs(year - c.year) > 1 ? -25 : 0;
    if (score > bestScore && score >= 70) { bestScore = score; best = c.item; }
  }
  return best;
}
