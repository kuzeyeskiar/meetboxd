/**
 * Browser-side cinema adapter.
 *
 * Everything live goes through our own route handler, `/api/cinema/search`,
 * which talks to TMDB (when a key is configured on the server) or IMDb's public
 * suggestion index, and merges the curated catalog in. The browser never sees an
 * API key and never hits a third-party API directly (no CORS issues).
 *
 * The catalog is bundled, so search keeps working offline.
 */
import { catalogMatch, searchCatalog, searchCatalogDirectors } from "./cinema/catalog";
import type { CinemaSource, DirectorResult, DirectorSearchResponse, FilmSearchResponse } from "./cinema/types";
import type { Film } from "./types";
import { filmKey, normalize } from "./utils";

export { searchCatalog, searchCatalogDirectors };
export type { CinemaSource, DirectorResult };

const ENDPOINT = "/api/cinema/search";

async function request<T>(params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${ENDPOINT}?${new URLSearchParams(params)}`, { signal, headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`cinema search ${res.status}`);
  return (await res.json()) as T;
}

let lastProvider: Exclude<CinemaSource, "catalog"> | null = null;

/** The upstream the server is configured with, as reported by the last response. */
export const knownProvider = () => lastProvider;

/** Ask the server which upstream it uses (cheap: an empty query never leaves the server). */
export async function fetchProvider(): Promise<Exclude<CinemaSource, "catalog"> | null> {
  try {
    const r = await request<FilmSearchResponse>({ q: "", type: "movie" });
    lastProvider = r.provider;
    return r.provider;
  } catch {
    return null;
  }
}

export async function searchFilms(query: string, signal?: AbortSignal): Promise<{ films: Film[]; source: CinemaSource }> {
  const q = query.trim();
  if (normalize(q).length < 2) return { films: searchCatalog(q), source: "catalog" };
  try {
    const r = await request<FilmSearchResponse>({ q, type: "movie" }, signal);
    lastProvider = r.provider;
    r.films.forEach(rememberPoster);
    return { films: r.films, source: r.source };
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    return { films: searchCatalog(q), source: "catalog" };
  }
}

export async function searchDirectors(query: string, signal?: AbortSignal): Promise<{ directors: DirectorResult[]; source: CinemaSource }> {
  const q = query.trim();
  if (normalize(q).length < 2) return { directors: searchCatalogDirectors(q), source: "catalog" };
  try {
    const r = await request<DirectorSearchResponse>({ q, type: "director" }, signal);
    lastProvider = r.provider;
    return { directors: r.directors, source: r.source };
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    return { directors: searchCatalogDirectors(q), source: "catalog" };
  }
}

// ---------------------------------------------------------------------------
// Poster resolution for films saved without art (older profiles, Supabase rows)

const POSTER_CACHE_KEY = "meetboxd:posters:v2";
const posterMemory = new Map<string, string | null>();
const inflight = new Map<string, Promise<string | null>>();

function loadPosterCache() {
  if (posterMemory.size || typeof localStorage === "undefined") return;
  try {
    const raw = localStorage.getItem(POSTER_CACHE_KEY);
    if (raw) for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, string | null>)) posterMemory.set(k, v);
  } catch {
    /* ignore a corrupt cache */
  }
}

function persistPosterCache() {
  try {
    localStorage.setItem(POSTER_CACHE_KEY, JSON.stringify(Object.fromEntries(posterMemory)));
  } catch {
    /* quota: fine, memory still works */
  }
}

function rememberPoster(f: Film) {
  if (f.posterUrl) posterMemory.set(filmKey(f), f.posterUrl);
}

/** Synchronous best guess: the film's own art, the catalog's, or a cached lookup. `undefined` = unknown yet. */
export function cachedPoster(film: Film): string | null | undefined {
  if (film.posterUrl) return film.posterUrl;
  const local = catalogMatch(film);
  if (local?.posterUrl) return local.posterUrl;
  loadPosterCache();
  return posterMemory.get(filmKey(film));
}

export function resolvePoster(film: Film): Promise<string | null> {
  const known = cachedPoster(film);
  if (known !== undefined) return Promise.resolve(known);
  const key = filmKey(film);
  const existing = inflight.get(key);
  if (existing) return existing;
  const p = request<FilmSearchResponse>({ q: film.title, type: "movie" })
    .then((r) => {
      const hit =
        r.films.find((f) => f.posterUrl && filmKey(f) === key) ??
        r.films.find((f) => f.posterUrl && normalize(f.title) === normalize(film.title) && Math.abs(f.year - film.year) <= 1);
      const url = hit?.posterUrl ?? null;
      posterMemory.set(key, url);
      persistPosterCache();
      return url;
    })
    .catch(() => null)
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
