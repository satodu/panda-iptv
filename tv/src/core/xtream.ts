// Port de lib/features/auth/data/xtream_service.dart e lib/features/live/data/live_service.dart
export interface Account {
  expDate?: string;
  serverUrl: string;
  username: string;
  password: string;
}
export interface LiveCategory { id: string; name: string }
export interface LiveStream { id: number; num?: number; name: string; icon: string; categoryId: string; epgChannelId?: string }

export class AuthError extends Error {
  constructor(public key: string, public args?: Record<string, string | number>) {
    super(key);
  }
}

export function formatServerUrl(url: string): string {
  let clean = url.trim();
  if (!clean) return clean;
  if (!/^https?:\/\//i.test(clean)) clean = `http://${clean}`;
  clean = clean.replace(/\/+$/, '');
  clean = clean.replace(/\/(player_api|get)\.php$/, '').replace(/\/+$/, '');
  return clean;
}

async function getJson(url: string, timeoutMs: number): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (res.status === 401 || res.status === 403) throw new AuthError('auth.invalid_credentials');
    if (!res.ok) throw new AuthError('auth.server_http_error', { code: res.status });
    const body = (await res.text()).trim();
    if (!body) throw new AuthError('auth.server_invalid_response');
    if (body.startsWith('<') || /<html|xui\.one/i.test(body)) {
      throw new AuthError('auth.invalid_credentials_or_server');
    }
    try { return JSON.parse(body); } catch { throw new AuthError('auth.server_invalid_response'); }
  } catch (e) {
    if (e instanceof AuthError) throw e;
    if ((e as Error).name === 'AbortError') throw new AuthError('auth.server_timeout');
    throw new AuthError('auth.server_connection_error');
  } finally {
    clearTimeout(timer);
  }
}

function apiUrl(a: Account, action?: string, params: Record<string, string> = {}): string {
  const q = new URLSearchParams({ username: a.username, password: a.password });
  if (action) q.set('action', action);
  for (const [k, v] of Object.entries(params)) q.set(k, v);
  return `${a.serverUrl}/player_api.php?${q.toString()}`;
}

export async function login(serverUrl: string, username: string, password: string): Promise<Account> {
  const account: Account = { serverUrl: formatServerUrl(serverUrl), username, password };
  const data = (await getJson(apiUrl(account), 15000)) as {
    user_info?: { auth?: number | string; status?: string; exp_date?: string | number | null };
  };
  const info = data?.user_info;
  if (!info || info.auth === 0 || info.auth === '0') throw new AuthError('auth.invalid_credentials');
  const status = String(info.status ?? '').toLowerCase();
  if (['disabled', 'expired', 'banned'].includes(status)) throw new AuthError('auth.account_disabled');
  account.expDate = info.exp_date == null ? '' : String(info.exp_date);
  return account;
}

export async function getLiveCategories(a: Account): Promise<LiveCategory[]> {
  const data = await getJson(apiUrl(a, 'get_live_categories'), 15000);
  if (!Array.isArray(data)) return [];
  return data.map((c) => ({ id: String(c.category_id), name: String(c.category_name) }));
}

export async function getLiveStreams(a: Account, categoryId?: string): Promise<LiveStream[]> {
  const params: Record<string, string> = {};
  if (categoryId && categoryId !== 'all') params.category_id = categoryId;
  const data = await getJson(apiUrl(a, 'get_live_streams', params), 20000);
  if (!Array.isArray(data)) return [];
  return data.map((s) => ({
    id: Number(s.stream_id),
    num: Number(s.num ?? 0) || 0,
    name: String(s.name ?? ''),
    icon: String(s.stream_icon ?? ''),
    categoryId: String(s.category_id ?? ''),
    epgChannelId: s.epg_channel_id ? String(s.epg_channel_id) : undefined,
  }));
}

// live_stream_item.dart: formattedNumber e resolutionTag
export const channelNumber = (c: LiveStream) => `#${String(c.num ?? 0).padStart(3, '0')}`;
export function resolutionTag(name: string): string {
  const u = name.toUpperCase();
  if (u.includes('4K') || u.includes('UHD')) return '4K';
  if (u.includes('FHD') || u.includes('1080')) return 'FHD';
  if (u.includes('HD') || u.includes('720')) return 'HD';
  if (u.includes('SD') || u.includes('480')) return 'SD';
  return 'LIVE';
}

// ---------- EPG (live_service.dart getShortEpg + live_epg_item.dart) ----------
export interface EpgItem { id: string; title: string; description?: string; start: number; stop: number }

// Xtream costuma mandar title/description em base64 (UTF-8)
function decodeB64(raw: unknown): string {
  const s = raw == null ? '' : String(raw).trim();
  if (!s) return '';
  if (/^[A-Za-z0-9+/=]+$/.test(s) && s.length % 4 === 0) {
    try {
      const bin = atob(s);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const out = new TextDecoder('utf-8').decode(bytes).trim();
      if (out) return out;
    } catch { /* nao era base64 */ }
  }
  return s;
}
const toTs = (ts: unknown, date: unknown) => {
  const n = parseInt(String(ts ?? ''), 10);
  if (Number.isFinite(n) && n > 0) return n;
  const d = Date.parse(String(date ?? '').replace(' ', 'T'));
  return Number.isFinite(d) ? Math.floor(d / 1000) : 0;
};

export async function getShortEpg(a: Account, streamId: number, limit = 10): Promise<EpgItem[]> {
  try {
    const d = (await getJson(apiUrl(a, 'get_short_epg', { stream_id: String(streamId), limit: String(limit) }), 10000)) as { epg_listings?: Array<Record<string, unknown>> };
    return (d?.epg_listings ?? []).map((j) => ({
      id: String(j.id ?? ''), title: decodeB64(j.title), description: decodeB64(j.description) || undefined,
      start: toTs(j.start_timestamp, j.start), stop: toTs(j.stop_timestamp, j.end ?? j.stop),
    }));
  } catch { return []; }
}

const nowSec = () => Math.floor(Date.now() / 1000);
export const epgIsNow = (e: EpgItem) => { const n = nowSec(); return e.start > 0 && e.stop > 0 && n >= e.start && n <= e.stop; };
export const epgProgress = (e: EpgItem) => (epgIsNow(e) && e.stop > e.start ? Math.min(1, Math.max(0, (nowSec() - e.start) / (e.stop - e.start))) : 0);
export const epgRemaining = (e: EpgItem) => (epgIsNow(e) ? Math.max(0, Math.floor((e.stop - nowSec()) / 60)) : 0);
export function epgTime(e: EpgItem): string {
  const f = (ts: number) => { if (!ts) return ''; const d = new Date(ts * 1000); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const a = f(e.start); const b = f(e.stop);
  return a && b ? `${a} - ${b}` : a;
}

export function liveStreamUrl(a: Account, id: number, ext: 'm3u8' | 'ts' = 'm3u8'): string {
  return `${a.serverUrl}/live/${a.username}/${a.password}/${id}.${ext}`;
}

// ---------- VOD (lib/features/vod/data/vod_service.dart) ----------
export interface VodItem { id: number; name: string; icon: string; rating: number; categoryId: string; ext: string; year?: string }
export interface VodDetail { id: number; name: string; cover?: string; backdrop?: string; plot?: string; director?: string; cast?: string; genre?: string; releaseDate?: string; duration?: string; rating: number; ext: string }

const YEAR = /\b(19\d\d|20\d\d)\b/;
const num = (v: unknown) => { const n = parseFloat(String(v ?? '0')); return Number.isFinite(n) ? n : 0; };
const str = (v: unknown): string | undefined => { const s = v == null ? '' : String(v).trim(); return s && s !== 'null' && s !== 'undefined' ? s : undefined; };

// Igual ao Flutter: rating ?? rating_5based, parse direto
const ratingOf = (j: Record<string, unknown>) => num(j.rating ?? j.rating_5based);

export async function getVodCategories(a: Account): Promise<LiveCategory[]> {
  const data = await getJson(apiUrl(a, 'get_vod_categories'), 15000);
  return Array.isArray(data) ? data.map((c) => ({ id: String(c.category_id), name: String(c.category_name) })) : [];
}
export async function getVodStreams(a: Account, categoryId?: string): Promise<VodItem[]> {
  const p: Record<string, string> = {};
  if (categoryId && categoryId !== 'all') p.category_id = categoryId;
  const data = await getJson(apiUrl(a, 'get_vod_streams', p), 20000);
  if (!Array.isArray(data)) return [];
  return data.map((j) => ({
    id: Number(j.stream_id), name: String(j.name ?? 'Sem título'), icon: String(j.stream_icon ?? ''), rating: ratingOf(j),
    categoryId: String(j.category_id ?? ''), ext: str(j.container_extension) ?? 'mp4',
    year: str(j.releaseDate ?? j.releasedate ?? j.release_date ?? j.year)?.match(YEAR)?.[1] ?? String(j.name ?? '').match(YEAR)?.[1],
  }));
}
export async function getVodInfo(a: Account, id: number): Promise<VodDetail> {
  const d = (await getJson(apiUrl(a, 'get_vod_info', { vod_id: String(id) }), 15000)) as { info?: Record<string, unknown>; movie_data?: Record<string, unknown> };
  const info = d.info ?? {}; const md = d.movie_data ?? {};
  const bd = info.backdrop_path;
  return {
    id, name: str(md.name ?? info.name) ?? '', cover: str(info.movie_image ?? info.cover_big), backdrop: str(Array.isArray(bd) ? bd[0] : bd),
    plot: str(info.plot ?? info.description), director: str(info.director), cast: str(info.cast ?? info.actors), genre: str(info.genre),
    releaseDate: str(info.releasedate ?? info.release_date), duration: str(info.duration), rating: ratingOf(info), ext: str(md.container_extension) ?? 'mp4',
  };
}
export const vodStreamUrl = (a: Account, id: number, ext = 'mp4') => `${a.serverUrl}/movie/${a.username}/${a.password}/${id}.${ext.replace('.', '') || 'mp4'}`;

// ---------- Series (lib/features/series/data/series_service.dart) ----------
export interface SeriesItem { id: number; name: string; cover: string; rating: number; categoryId: string; year?: string; genre?: string }
export interface Episode { id: string; num: number; title: string; ext: string; duration?: string; plot?: string; image?: string }
export interface SeriesDetail { id: number; name: string; cover?: string; backdrop?: string; plot?: string; cast?: string; director?: string; genre?: string; releaseDate?: string; rating: number; seasons: string[]; episodes: Record<string, Episode[]> }

export async function getSeriesCategories(a: Account): Promise<LiveCategory[]> {
  const data = await getJson(apiUrl(a, 'get_series_categories'), 15000);
  return Array.isArray(data) ? data.map((c) => ({ id: String(c.category_id), name: String(c.category_name) })) : [];
}
export async function getSeriesList(a: Account, categoryId?: string): Promise<SeriesItem[]> {
  const p: Record<string, string> = {};
  if (categoryId && categoryId !== 'all') p.category_id = categoryId;
  const data = await getJson(apiUrl(a, 'get_series', p), 20000);
  if (!Array.isArray(data)) return [];
  return data.map((j) => ({
    id: Number(j.series_id), name: String(j.name ?? 'Sem título'), cover: String(j.cover ?? ''), rating: ratingOf(j), categoryId: String(j.category_id ?? ''), genre: str(j.genre),
    year: str(j.releaseDate ?? j.releasedate ?? j.release_date ?? j.year)?.match(YEAR)?.[1] ?? String(j.name ?? '').match(YEAR)?.[1],
  }));
}
export async function getSeriesInfo(a: Account, id: number): Promise<SeriesDetail> {
  const d = (await getJson(apiUrl(a, 'get_series_info', { series_id: String(id) }), 15000)) as { info?: Record<string, unknown>; episodes?: Record<string, Array<Record<string, unknown>>> | Array<Array<Record<string, unknown>>> };
  const info = d.info ?? {};
  const raw = d.episodes ?? {};
  const entries: Array<[string, Array<Record<string, unknown>>]> = Array.isArray(raw) ? raw.map((v, i) => [String(i + 1), v]) : Object.entries(raw);
  const episodes: Record<string, Episode[]> = {};
  for (const [season, list] of entries) {
    episodes[season] = (list ?? []).map((e) => {
      const ei = (e.info ?? {}) as Record<string, unknown>;
      return { id: String(e.id ?? ''), num: Number(e.episode_num ?? 1), title: str(e.title) ?? `Episódio ${e.episode_num ?? ''}`, ext: str(e.container_extension) ?? 'mp4', duration: str(ei.duration), plot: str(ei.plot), image: str(ei.movie_image) };
    });
  }
  const bd = info.backdrop_path;
  return {
    id, name: str(info.name) ?? '', cover: str(info.cover), backdrop: str(Array.isArray(bd) ? bd[0] : bd), plot: str(info.plot), cast: str(info.cast), director: str(info.director),
    genre: str(info.genre), releaseDate: str(info.releaseDate ?? info.releasedate), rating: ratingOf(info),
    seasons: Object.keys(episodes).sort((x, y) => Number(x) - Number(y)), episodes,
  };
}
export const seriesStreamUrl = (a: Account, episodeId: string, ext = 'mp4') => `${a.serverUrl}/series/${a.username}/${a.password}/${episodeId}.${ext.replace('.', '') || 'mp4'}`;
