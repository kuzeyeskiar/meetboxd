/**
 * TMDB v3, server-side only. Used when `TMDB_API_KEY` (or the legacy
 * `NEXT_PUBLIC_TMDB_API_KEY`) is set. Accepts a v3 key or a v4 read token.
 * Parsing is pure and unit-tested; fetching lives in `search.ts`.
 */
import type { Film, GenreId } from "../types";
import type { DirectorResult } from "./types";

export const TMDB_API = "https://api.themoviedb.org/3";
export const TMDB_IMG = "https://image.tmdb.org/t/p";

export function tmdbKey(): string {
  return (process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || "").trim();
}

/** v4 read-access tokens are JWTs; v3 keys are 32-char hex. */
export function tmdbRequest(path: string, params: Record<string, string>): { url: string; headers: HeadersInit } {
  const key = tmdbKey();
  const url = new URL(TMDB_API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const headers: Record<string, string> = { accept: "application/json" };
  if (key.startsWith("eyJ") || key.length > 40) headers.Authorization = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);
  return { url: url.toString(), headers };
}

// TMDB genre ids → our taxonomy
export const TMDB_GENRES: Record<number, GenreId> = {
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

export interface TmdbMovie {
  id: number;
  title: string;
  release_date?: string;
  poster_path?: string | null;
  genre_ids?: number[];
  genres?: { id: number }[];
  runtime?: number;
  vote_average?: number;
  vote_count?: number;
  imdb_id?: string | null;
  external_ids?: { imdb_id?: string | null };
  credits?: { crew: { job: string; name: string }[]; cast?: { name: string }[] };
  production_countries?: { name: string }[];
}

export interface TmdbPerson {
  id: number;
  name: string;
  profile_path?: string | null;
  known_for_department?: string;
  known_for?: { title?: string; name?: string; release_date?: string; first_air_date?: string; media_type?: string }[];
}

export function tmdbMovieToFilm(m: TmdbMovie): Film | null {
  const year = Number(m.release_date?.slice(0, 4));
  if (!m.title || !year) return null;
  const genres = (m.genre_ids ?? m.genres?.map((g) => g.id) ?? [])
    .map((id) => TMDB_GENRES[id])
    .filter((g): g is GenreId => Boolean(g));
  const imdbId = m.imdb_id || m.external_ids?.imdb_id || undefined;
  return {
    id: `tmdb-${m.id}`,
    title: m.title,
    year,
    director: m.credits?.crew.filter((c) => c.job === "Director").map((c) => c.name).join(" & ") ?? "",
    genres,
    runtime: m.runtime || undefined,
    country: m.production_countries?.[0]?.name,
    tmdbId: m.id,
    tmdbRating: m.vote_count && m.vote_count >= 20 && m.vote_average ? Math.round(m.vote_average * 10) / 10 : undefined,
    imdbId,
    posterUrl: m.poster_path ? `${TMDB_IMG}/w500${m.poster_path}` : undefined,
    cast: m.credits?.cast?.slice(0, 2).map((c) => c.name).join(", ") || undefined,
  };
}

export function tmdbPersonToDirector(p: TmdbPerson): DirectorResult {
  const knownFor = (p.known_for ?? [])
    .filter((k) => k.media_type !== "tv")
    .map((k) => {
      const title = k.title ?? k.name ?? "";
      const year = (k.release_date ?? k.first_air_date ?? "").slice(0, 4);
      return year ? `${title} (${year})` : title;
    })
    .filter(Boolean)
    .slice(0, 3);
  return {
    id: `tmdb-person-${p.id}`,
    name: p.name,
    tmdbId: p.id,
    photo: p.profile_path ? `${TMDB_IMG}/h632${p.profile_path}` : undefined,
    role: p.known_for_department === "Directing" ? "Director" : p.known_for_department,
    knownFor,
  };
}

/** Directors first, then other crew, then actors. */
export function rankTmdbPeople(people: TmdbPerson[]): TmdbPerson[] {
  const order = (p: TmdbPerson) => (p.known_for_department === "Directing" ? 0 : p.known_for_department === "Writing" ? 1 : p.known_for_department === "Acting" ? 3 : 2);
  return [...people].sort((a, b) => order(a) - order(b));
}
