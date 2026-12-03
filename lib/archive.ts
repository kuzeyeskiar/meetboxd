/**
 * The cinema graph behind the Archive and the Film / Auteur dossiers: who
 * loves which film, who follows which director, and the catalog filters and
 * sorts. Pure (no React, no storage), so it is unit-tested directly.
 */
import { eraOfYear } from "@/data/taxonomy";
import type { EraId, Film, GenreId, Profile } from "./types";
import { filmKey, normalize } from "./utils";

export type FilmRelation = "favorite" | "topFive" | "doubleFeature" | "lastWatched" | "watchlist";

/** Strongest first: a Four Favorite says more than a watchlist entry. */
export const RELATION_ORDER: FilmRelation[] = ["favorite", "topFive", "doubleFeature", "lastWatched", "watchlist"];

export interface FilmLover {
  profile: Profile;
  relations: FilmRelation[];
}

export const sameDirector = (a: string, b: string) => Boolean(a && b) && normalize(a) === normalize(b);

/** Every way a profile holds this film. */
export function relationsTo(film: Pick<Film, "title" | "year">, p: Profile): FilmRelation[] {
  const k = filmKey(film);
  const has = (list?: Film[]) => Boolean(list?.some((f) => filmKey(f) === k));
  const out: FilmRelation[] = [];
  if (has(p.favorites)) out.push("favorite");
  if (has(p.topFive) && !out.includes("favorite")) out.push("topFive");
  if (p.doubleFeature && filmKey(p.doubleFeature.film) === k) out.push("doubleFeature");
  if (p.lastWatched && filmKey(p.lastWatched.film) === k && p.lastWatched.rating >= 3.5) out.push("lastWatched");
  if (has(p.watchlist)) out.push("watchlist");
  return out;
}

/** WHO LOVES THIS FILM: everyone holding it, strongest relation first. */
export function whoLoves(film: Pick<Film, "title" | "year">, profiles: Profile[]): FilmLover[] {
  return profiles
    .map((profile) => ({ profile, relations: relationsTo(film, profile) }))
    .filter((x) => x.relations.length > 0)
    .sort((a, b) => RELATION_ORDER.indexOf(a.relations[0]!) - RELATION_ORDER.indexOf(b.relations[0]!) || b.relations.length - a.relations.length || a.profile.displayName.localeCompare(b.profile.displayName));
}

/** `filmKey → number of cinephiles who love or want to see it`, for the whole catalog at once. */
export function loveCounts(profiles: Profile[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const p of profiles) {
    const keys = new Set<string>();
    for (const f of [...p.favorites, ...(p.topFive ?? []), ...(p.watchlist ?? [])]) keys.add(filmKey(f));
    if (p.doubleFeature) keys.add(filmKey(p.doubleFeature.film));
    if (p.lastWatched && p.lastWatched.rating >= 3.5) keys.add(filmKey(p.lastWatched.film));
    for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return counts;
}

export type FollowReason = "follows" | "inFour";

export interface AuteurFollower {
  profile: Profile;
  reasons: FollowReason[];
  /** Their films by this director, from Four Favorites and Top Five. */
  films: Film[];
}

/** Cinephiles who follow a director (named in their three) or keep one of their films in their Four / Top Five. */
export function followersOf(director: string, profiles: Profile[]): AuteurFollower[] {
  return profiles
    .map((profile) => {
      const reasons: FollowReason[] = [];
      if (profile.directors.some((d) => sameDirector(d, director))) reasons.push("follows");
      const seen = new Set<string>();
      const films = [...profile.favorites, ...(profile.topFive ?? [])].filter((f) => {
        const k = filmKey(f);
        if (seen.has(k) || !sameDirector(f.director, director)) return false;
        seen.add(k);
        return true;
      });
      if (films.length) reasons.push("inFour");
      return { profile, reasons, films };
    })
    .filter((x) => x.reasons.length > 0)
    .sort((a, b) => Number(b.reasons.includes("follows")) - Number(a.reasons.includes("follows")) || b.films.length - a.films.length || a.profile.displayName.localeCompare(b.profile.displayName));
}

/** A director's films in the catalog, oldest first. Co-directed credits count for each name. */
export function filmsBy(director: string, catalog: Film[]): Film[] {
  return catalog.filter((f) => sameDirector(f.director, director) || f.director.split(/\s*&\s*/).some((d) => sameDirector(d, director))).sort((a, b) => a.year - b.year);
}

// ---------------------------------------------------------------------------
// Archive filters

export const TURKISH = "turkish";

export interface ArchiveQuery {
  query: string;
  genre: GenreId | "any";
  era: EraId | "any";
  /** `any`, `turkish`, or an exact country name from the catalog. */
  country: string;
  auteur: string | "any";
  sort: ArchiveSort;
}

export type ArchiveSort = "loved" | "year-desc" | "year-asc" | "rating" | "title";

export const DEFAULT_ARCHIVE_QUERY: ArchiveQuery = { query: "", genre: "any", era: "any", country: "any", auteur: "any", sort: "loved" };

const isTurkish = (f: Film) => f.country === "Türkiye";

export function filterArchive(films: Film[], q: ArchiveQuery, loved: Map<string, number> = new Map()): Film[] {
  const terms = normalize(q.query).split(" ").filter(Boolean);
  const out = films.filter((f) => {
    if (q.genre !== "any" && !f.genres.includes(q.genre)) return false;
    if (q.era !== "any" && eraOfYear(f.year) !== q.era) return false;
    if (q.country === TURKISH ? !isTurkish(f) : q.country !== "any" && f.country !== q.country) return false;
    if (q.auteur !== "any" && !filmsBy(q.auteur, [f]).length) return false;
    if (terms.length) {
      const hay = normalize(`${f.title} ${f.originalTitle ?? ""} ${f.director} ${f.year} ${f.country ?? ""}`);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
  const byTitle = (a: Film, b: Film) => a.title.localeCompare(b.title);
  const sorters: Record<ArchiveSort, (a: Film, b: Film) => number> = {
    loved: (a, b) => (loved.get(filmKey(b)) ?? 0) - (loved.get(filmKey(a)) ?? 0) || (b.imdbRating ?? 0) - (a.imdbRating ?? 0) || byTitle(a, b),
    "year-desc": (a, b) => b.year - a.year || byTitle(a, b),
    "year-asc": (a, b) => a.year - b.year || byTitle(a, b),
    rating: (a, b) => (b.imdbRating ?? b.tmdbRating ?? 0) - (a.imdbRating ?? a.tmdbRating ?? 0) || byTitle(a, b),
    title: byTitle,
  };
  return out.sort(sorters[q.sort]);
}

/** Countries in the catalog, most films first. */
export function catalogCountries(films: Film[]): { country: string; count: number }[] {
  const m = new Map<string, number>();
  for (const f of films) if (f.country) m.set(f.country, (m.get(f.country) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([country, count]) => ({ country, count }));
}
