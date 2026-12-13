// Port de lib/core/services/tmdb_service.dart (mesma chave de desenvolvimento do Flutter).
const API_KEY = (import.meta.env.VITE_TMDB_API_KEY as string | undefined) || 'd839aab0186e37fc42d8ed75154e8177';
const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';

export interface TmdbMovie { id: number; title: string; poster?: string; backdrop?: string; overview?: string; rating: number; releaseDate?: string }
export interface TmdbActor { id: number; name: string; character?: string; photo?: string }
export interface TmdbActorDetail { id: number; name: string; biography?: string; photo?: string; birthday?: string; placeOfBirth?: string; filmography: TmdbMovie[] }

type Json = Record<string, unknown>;
const img = (size: string, p: unknown) => (typeof p === 'string' && p ? `${IMG}/${size}${p}` : undefined);

async function get(path: string, params: Record<string, string> = {}): Promise<Json | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const q = new URLSearchParams({ api_key: API_KEY, language: 'pt-BR', ...params });
    const res = await fetch(`${BASE}${path}?${q.toString()}`, { signal: ctrl.signal });
    return res.ok ? ((await res.json()) as Json) : null;
  } catch { return null; } finally { clearTimeout(timer); }
}

function movie(j: Json): TmdbMovie {
  return {
    id: Number(j.id ?? 0), title: String(j.title ?? j.name ?? ''), poster: img('w500', j.poster_path), backdrop: img('w780', j.backdrop_path),
    overview: typeof j.overview === 'string' ? j.overview : undefined, rating: Number(j.vote_average ?? 0) || 0,
    releaseDate: (j.release_date ?? j.first_air_date) as string | undefined,
  };
}
const movies = (d: Json | null) => ((d?.results as Json[] | undefined) ?? []).map(movie).filter((m) => m.title);

export async function searchMovieId(title: string, year?: string): Promise<number | undefined> {
  const clean = title.replace(/\[.*?\]|\(.*?\)|4K|FHD|HD/gi, '').trim();
  const p: Record<string, string> = { query: clean };
  const y = year?.match(/\d{4}/)?.[0];
  if (y) p.year = y;
  const d = await get('/search/movie', p);
  const first = (d?.results as Json[] | undefined)?.[0];
  return first ? Number(first.id) : undefined;
}

export async function getMovieRuntime(id: number): Promise<number | undefined> {
  const r = Number((await get(`/movie/${id}`))?.runtime ?? 0);
  return r > 0 ? r : undefined;
}

// recommendations, com fallback para similar (igual ao Flutter)
export async function getSimilarMovies(id: number): Promise<TmdbMovie[]> {
  const rec = movies(await get(`/movie/${id}/recommendations`));
  return rec.length ? rec : movies(await get(`/movie/${id}/similar`));
}

export async function getMovieCredits(id: number): Promise<TmdbActor[]> {
  const cast = ((await get(`/movie/${id}/credits`))?.cast as Json[] | undefined) ?? [];
  return cast.slice(0, 15).map((a) => ({ id: Number(a.id ?? 0), name: String(a.name ?? ''), character: (a.character as string) || undefined, photo: img('w300', a.profile_path) }));
}

export async function getActorDetail(id: number): Promise<TmdbActorDetail | undefined> {
  const [d, c] = await Promise.all([get(`/person/${id}`), get(`/person/${id}/movie_credits`)]);
  if (!d) return undefined;
  const film = (((c?.cast as Json[] | undefined) ?? []).map(movie).filter((m) => m.title)).sort((a, b) => b.rating - a.rating);
  return {
    id: Number(d.id ?? id), name: String(d.name ?? ''), biography: (d.biography as string) || undefined, photo: img('w500', d.profile_path),
    birthday: (d.birthday as string) || undefined, placeOfBirth: (d.place_of_birth as string) || undefined, filmography: film,
  };
}

export async function searchTvId(title: string, year?: string): Promise<number | undefined> {
  const clean = title.replace(/\[.*?\]|\(.*?\)|4K|FHD|HD|TEMPORADA.*|TEMP.*|S\d+.*/gi, '').trim();
  const p: Record<string, string> = { query: clean };
  const y = year?.match(/\d{4}/)?.[0];
  if (y) p.first_air_date_year = y;
  const first = ((await get('/search/tv', p))?.results as Json[] | undefined)?.[0];
  return first ? Number(first.id) : undefined;
}

export async function getSimilarTv(id: number): Promise<TmdbMovie[]> {
  const rec = movies(await get(`/tv/${id}/recommendations`));
  return rec.length ? rec : movies(await get(`/tv/${id}/similar`));
}
