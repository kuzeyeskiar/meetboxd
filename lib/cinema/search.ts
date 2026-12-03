import "server-only";
/**
 * Server-side cinema search used by `app/api/cinema/search/route.ts`.
 *
 * Upstream calls are cached with `use cache` + `cacheLife('hours')`, keyed by
 * the normalized query. They throw on failure so a degraded answer is never
 * cached; the uncached wrappers fall back TMDB → IMDb → catalog.
 */
import { cacheLife } from "next/cache";
import type { Film } from "../types";
import { normalize } from "../utils";
import { mergeDirectors, mergeFilms, searchCatalog, searchCatalogDirectors } from "./catalog";
import { imdbNamesUrl, imdbTitlesUrl, parseNames, parseTitles } from "./imdb";
import { rankTmdbPeople, tmdbKey, tmdbMovieToFilm, tmdbPersonToDirector, tmdbRequest, type TmdbMovie, type TmdbPerson } from "./tmdb";
import type { CinemaSource, DirectorResult, DirectorSearchResponse, FilmSearchResponse } from "./types";

const TIMEOUT_MS = 6000;
const DETAIL_LIMIT = 10;

async function getJson<T>(url: string, headers?: HeadersInit): Promise<T> {
  const res = await fetch(url, { headers: { accept: "application/json", ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${new URL(url).host} responded ${res.status}`);
  return (await res.json()) as T;
}

// -- IMDb ---------------------------------------------------------------------

async function imdbTitles(q: string): Promise<Film[]> {
  "use cache";
  cacheLife("hours");
  return parseTitles(await getJson(imdbTitlesUrl(q)));
}

async function imdbPeople(q: string): Promise<DirectorResult[]> {
  "use cache";
  cacheLife("hours");
  return parseNames(await getJson(imdbNamesUrl(q)));
}

// -- TMDB ---------------------------------------------------------------------

async function tmdb<T>(path: string, params: Record<string, string>): Promise<T> {
  const { url, headers } = tmdbRequest(path, params);
  return getJson<T>(url, headers);
}

async function tmdbMovies(q: string): Promise<Film[]> {
  "use cache";
  cacheLife("hours");
  const { results } = await tmdb<{ results: TmdbMovie[] }>("/search/movie", { query: q, include_adult: "false", language: "en-US", page: "1" });
  // Search results carry no crew: fetch details (director, IMDb id, runtime) for the top hits.
  const detailed = await Promise.all(
    results.slice(0, DETAIL_LIMIT).map((m) =>
      tmdb<TmdbMovie>(`/movie/${m.id}`, { append_to_response: "credits,external_ids", language: "en-US" }).catch(() => m),
    ),
  );
  return [...detailed, ...results.slice(DETAIL_LIMIT)].map(tmdbMovieToFilm).filter((f): f is Film => f !== null);
}

async function tmdbPeople(q: string): Promise<DirectorResult[]> {
  "use cache";
  cacheLife("hours");
  const { results } = await tmdb<{ results: TmdbPerson[] }>("/search/person", { query: q, include_adult: "false", language: "en-US", page: "1" });
  return rankTmdbPeople(results).map(tmdbPersonToDirector);
}

// -- Public API ---------------------------------------------------------------

export const cinemaProvider = (): "tmdb" | "imdb" => (tmdbKey() ? "tmdb" : "imdb");

const cleanQuery = (q: string) => q.replace(/\s+/g, " ").trim().slice(0, 80);

export async function searchMovies(rawQuery: string): Promise<FilmSearchResponse> {
  const query = cleanQuery(rawQuery);
  const provider = cinemaProvider();
  if (normalize(query).length < 2) return { query, source: "catalog", provider, films: searchCatalog(query) };

  const attempts: [CinemaSource, () => Promise<Film[]>][] = [];
  if (provider === "tmdb") attempts.push(["tmdb", () => tmdbMovies(normalize(query))]);
  attempts.push(["imdb", () => imdbTitles(normalize(query))]);

  for (const [source, run] of attempts) {
    try {
      return { query, source, provider, films: mergeFilms(await run(), query) };
    } catch (err) {
      console.warn(`[cinema] ${source} film search failed:`, (err as Error).message);
    }
  }
  return { query, source: "catalog", provider, films: searchCatalog(query) };
}

export async function searchDirectors(rawQuery: string): Promise<DirectorSearchResponse> {
  const query = cleanQuery(rawQuery);
  const provider = cinemaProvider();
  if (normalize(query).length < 2) return { query, source: "catalog", provider, directors: searchCatalogDirectors(query) };

  const attempts: [CinemaSource, () => Promise<DirectorResult[]>][] = [];
  if (provider === "tmdb") attempts.push(["tmdb", () => tmdbPeople(normalize(query))]);
  attempts.push(["imdb", () => imdbPeople(normalize(query))]);

  for (const [source, run] of attempts) {
    try {
      return { query, source, provider, directors: mergeDirectors(await run(), query) };
    } catch (err) {
      console.warn(`[cinema] ${source} director search failed:`, (err as Error).message);
    }
  }
  return { query, source: "catalog", provider, directors: searchCatalogDirectors(query) };
}
