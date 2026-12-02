/**
 * TMDB adapter
 * ------------
 * - With `NEXT_PUBLIC_TMDB_API_KEY` set (v3 API key or v4 read-access token),
 *   film search hits TMDB live and catalog films get real poster art.
 * - Without a key everything falls back to the built-in catalog and the
 *   editorial poster renderer — no broken images, no errors.
 */
import { FILMS } from "@/data/films";
import type { Film, GenreId } from "./types";
import { filmKey, normalize, paletteFor } from "./utils";

const API = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";
const KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY?.trim() || "";

export const isTmdbEnabled = (): boolean => KEY.length > 0;

/** v4 read-access tokens are JWTs; v3 keys are 32-char hex. */
const isBearer = (k: string) => k.startsWith("eyJ") || k.length > 40;

async function tmdbFetch<T>(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const headers: HeadersInit = { accept: "application/json" };
  if (isBearer(KEY)) headers.Authorization = `Bearer ${KEY}`;
  else url.searchParams.set("api_key", KEY);
  const res = await fetch(url, { headers, signal });
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return (await res.json()) as T;
}

// TMDB genre ids → our taxonomy
const TMDB_GENRES: Record<number, GenreId> = {
  18: "drama",
  10749: "romance",
  878: "scifi",
  27: "horror",
  53: "thriller",
  35: "comedy",
  16: "animation",
  80: "crime",
  14: "fantasy",
  9648: "mystery",
  10752: "war",
  37: "western",
  10402: "musical",
  99: "documentary",
};

interface TmdbMovie {
  id: number;
  title: string;
  release_date?: string;
  poster_path?: string | null;
  genre_ids?: number[];
  genres?: { id: number }[];
  runtime?: number;
  credits?: { crew: { job: string; name: string }[] };
  production_countries?: { name: string }[];
}

export const posterUrl = (path: string, size: "w185" | "w342" | "w500" = "w342") => `${IMG}/${size}${path}`;

function fromTmdb(m: TmdbMovie): Film | null {
  const year = Number(m.release_date?.slice(0, 4));
  if (!m.title || !year) return null;
  const local = FILMS.find((f) => filmKey(f) === filmKey({ title: m.title, year }));
  const genres = (m.genre_ids ?? m.genres?.map((g) => g.id) ?? [])
    .map((id) => TMDB_GENRES[id])
    .filter((g): g is GenreId => Boolean(g));
  const director = m.credits?.crew.find((c) => c.job === "Director")?.name;
  return {
    ...(local ?? paletteFor(`tmdb-${m.id}`)),
    id: local?.id ?? `tmdb-${m.id}`,
    title: m.title,
    year,
    director: director ?? local?.director ?? "",
    genres: genres.length ? genres : local?.genres ?? ["drama"],
    runtime: m.runtime ?? local?.runtime,
    country: m.production_countries?.[0]?.name ?? local?.country,
    tmdbId: m.id,
    posterUrl: m.poster_path ? posterUrl(m.poster_path) : undefined,
  };
}

// ---------------------------------------------------------------------------
// Catalog search (always available)

export function searchCatalog(query: string, limit = 24): Film[] {
  const q = normalize(query);
  if (!q) return FILMS.slice(0, limit);
  const terms = q.split(" ");
  const scored = FILMS.map((f) => {
    const title = normalize(f.title);
    const hay = `${title} ${normalize(f.director)} ${f.year}`;
    if (!terms.every((t) => hay.includes(t))) return null;
    const score = (title.startsWith(q) ? 3 : 0) + (title.includes(q) ? 2 : 0) + (normalize(f.director).includes(q) ? 1 : 0);
    return { f, score };
  }).filter((x): x is { f: Film; score: number } => x !== null);
  return scored.sort((a, b) => b.score - a.score || a.f.title.localeCompare(b.f.title)).slice(0, limit).map((x) => x.f);
}

// ---------------------------------------------------------------------------
// Unified search

export async function searchFilms(query: string, signal?: AbortSignal): Promise<{ films: Film[]; source: "tmdb" | "catalog" }> {
  const local = searchCatalog(query);
  if (!isTmdbEnabled() || normalize(query).length < 2) return { films: local, source: "catalog" };
  try {
    const data = await tmdbFetch<{ results: TmdbMovie[] }>(
      "/search/movie",
      { query, include_adult: "false", language: "en-US", page: "1" },
      signal,
    );
    const remote = data.results.map(fromTmdb).filter((f): f is Film => f !== null).slice(0, 20);
    // Catalog hits that TMDB didn't return stay visible underneath.
    const remoteKeys = new Set(remote.map(filmKey));
    return { films: [...remote, ...local.filter((f) => !remoteKeys.has(filmKey(f)))], source: "tmdb" };
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    return { films: local, source: "catalog" };
  }
}

/** Fill in director/runtime for a TMDB search result (search results omit credits). */
export async function enrichFilm(film: Film): Promise<Film> {
  if (!isTmdbEnabled() || !film.tmdbId || film.director) return film;
  try {
    const m = await tmdbFetch<TmdbMovie>(`/movie/${film.tmdbId}`, { append_to_response: "credits", language: "en-US" });
    return { ...film, ...fromTmdb(m), id: film.id };
  } catch {
    return film;
  }
}

// ---------------------------------------------------------------------------
// Poster resolution for catalog films (memory + localStorage cache)

const POSTER_CACHE_KEY = "meetboxd:posters:v1";
const posterMemory = new Map<string, string | null>();
const inflight = new Map<string, Promise<string | null>>();

function loadPosterCache() {
  if (posterMemory.size || typeof localStorage === "undefined") return;
  try {
    const raw = localStorage.getItem(POSTER_CACHE_KEY);
    if (raw) for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, string | null>)) posterMemory.set(k, v);
  } catch {
    /* ignore corrupt cache */
  }
}

function persistPosterCache() {
  try {
    localStorage.setItem(POSTER_CACHE_KEY, JSON.stringify(Object.fromEntries(posterMemory)));
  } catch {
    /* quota — fine */
  }
}

export function cachedPoster(film: Film): string | null | undefined {
  if (film.posterUrl) return film.posterUrl;
  loadPosterCache();
  return posterMemory.get(filmKey(film));
}

export function resolvePoster(film: Film): Promise<string | null> {
  if (film.posterUrl) return Promise.resolve(film.posterUrl);
  if (!isTmdbEnabled()) return Promise.resolve(null);
  const key = filmKey(film);
  const cached = cachedPoster(film);
  if (cached !== undefined) return Promise.resolve(cached);
  const existing = inflight.get(key);
  if (existing) return existing;
  const p = tmdbFetch<{ results: TmdbMovie[] }>("/search/movie", {
    query: film.title,
    year: String(film.year),
    include_adult: "false",
  })
    .then((d) => {
      const hit = d.results.find((r) => r.poster_path && Number(r.release_date?.slice(0, 4)) === film.year) ?? d.results.find((r) => r.poster_path);
      const url = hit?.poster_path ? posterUrl(hit.poster_path) : null;
      posterMemory.set(key, url);
      persistPosterCache();
      return url;
    })
    .catch(() => null)
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
