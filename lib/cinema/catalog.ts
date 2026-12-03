/**
 * Built-in catalog search + enrichment. Pure, shared by the route handler and
 * the browser (offline fallback), so it must stay free of server-only imports.
 */
import { FILMS } from "@/data/films";
import { DIRECTORS, directorByName } from "@/data/taxonomy";
import type { Film } from "../types";
import { filmKey, normalize, uniqueBy } from "../utils";
import type { DirectorResult } from "./types";

const BY_KEY = new Map(FILMS.map((f) => [filmKey(f), f]));
const BY_IMDB = new Map(FILMS.filter((f) => f.imdbId).map((f) => [f.imdbId!, f]));

/** The catalog copy of a film, matched by IMDb id or title + year. */
export function catalogMatch(f: Pick<Film, "title" | "year" | "imdbId">): Film | undefined {
  return (f.imdbId && BY_IMDB.get(f.imdbId)) || BY_KEY.get(filmKey(f));
}

export function searchCatalog(query: string, limit = 24): Film[] {
  const q = normalize(query);
  if (!q) return FILMS.slice(0, limit);
  const terms = q.split(" ");
  const scored = FILMS.map((f) => {
    const title = normalize(f.title);
    const original = f.originalTitle ? normalize(f.originalTitle) : "";
    const hay = `${title} ${original} ${normalize(f.director)} ${f.year} ${normalize(f.country ?? "")}`;
    if (!terms.every((t) => hay.includes(t))) return null;
    const score =
      (title.startsWith(q) || original.startsWith(q) ? 3 : 0) + (title.includes(q) || original.includes(q) ? 2 : 0) + (normalize(f.director).includes(q) ? 1 : 0);
    return { f, score };
  }).filter((x): x is { f: Film; score: number } => x !== null);
  return scored
    .sort((a, b) => b.score - a.score || a.f.title.localeCompare(b.f.title))
    .slice(0, limit)
    .map((x) => x.f);
}

/**
 * Remote results in upstream relevance order, each upgraded to the catalog
 * copy when we have one (director, genres, rating), followed by catalog hits
 * the upstream missed.
 */
export function mergeFilms(remote: Film[], query: string, limit = 24): Film[] {
  const enriched = remote.map((r) => {
    const local = catalogMatch(r);
    if (!local) return r;
    return { ...local, posterUrl: local.posterUrl ?? r.posterUrl, tmdbId: r.tmdbId ?? local.tmdbId, cast: r.cast ?? local.cast };
  });
  return uniqueBy([...enriched, ...searchCatalog(query, limit)], filmKey).slice(0, limit);
}

function catalogDirector(name: string): DirectorResult | null {
  const d = directorByName(name);
  if (!d) return null;
  return { id: d.imdbId ?? d.name, name: d.name, imdbId: d.imdbId, photo: d.photo, role: "Director", knownFor: d.knownFor, curated: true };
}

export function searchCatalogDirectors(query: string, limit = 12): DirectorResult[] {
  const q = normalize(query);
  const pool = q ? DIRECTORS.filter((d) => normalize(d.name).includes(q)) : DIRECTORS;
  return pool
    .slice()
    .sort((a, b) => Number(normalize(b.name).startsWith(q)) - Number(normalize(a.name).startsWith(q)))
    .slice(0, limit)
    .map((d) => catalogDirector(d.name)!);
}

/** Curated directors first (they carry our portraits + known films), then upstream people. */
export function mergeDirectors(remote: DirectorResult[], query: string, limit = 12): DirectorResult[] {
  const curated = searchCatalogDirectors(query, limit);
  const upgraded = remote.map((r) => catalogDirector(r.name) ?? r);
  return uniqueBy([...curated, ...upgraded], (d) => d.imdbId ?? normalize(d.name)).slice(0, limit);
}

/** Portrait + known films for a director name, if curated. */
export function directorProfile(name: string): DirectorResult | null {
  return catalogDirector(name);
}
