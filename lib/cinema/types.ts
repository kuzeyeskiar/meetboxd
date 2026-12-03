import type { Film } from "../types";

/** Which upstream answered: TMDB (API key set), IMDb's public suggestion index, or the built-in catalog only. */
export type CinemaSource = "tmdb" | "imdb" | "catalog";

export interface DirectorResult {
  /** Stable key: `nm…`, `tmdb-person-<id>` or the catalog name. */
  id: string;
  name: string;
  imdbId?: string;
  tmdbId?: number;
  photo?: string;
  /** "Director", "Writer", … as the upstream reports it. */
  role?: string;
  /** Up to three "Title (Year)" strings. */
  knownFor: string[];
  /** True when the director is in Meetboxd's curated directory. */
  curated?: boolean;
}

export interface FilmSearchResponse {
  query: string;
  /** Upstream that served this response. */
  source: CinemaSource;
  /** Upstream configured on the server (what `source` is when nothing fails). */
  provider: Exclude<CinemaSource, "catalog">;
  films: Film[];
}

export interface DirectorSearchResponse {
  query: string;
  source: CinemaSource;
  provider: Exclude<CinemaSource, "catalog">;
  directors: DirectorResult[];
}
