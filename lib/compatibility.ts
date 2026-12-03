/**
 * Cinema Compatibility Engine
 * ---------------------------
 * Compares two cinephile profiles and returns a weighted 0–99 score, a
 * per-dimension breakdown, and structured "common ground" highlights that the
 * UI turns into readable sentences ("You're both Wong Kar-wai devotees").
 *
 * Pure and locale-agnostic: no React, no storage, no strings for display.
 */
import { ERAS, eraOfYear } from "@/data/taxonomy";
import type { EraId, Film, GenreId, Profile, VibeId } from "./types";
import { filmKey, normalize, uniqueBy } from "./utils";

export const WEIGHTS = {
  films: 0.32,
  directors: 0.26,
  genres: 0.2,
  eras: 0.12,
  vibes: 0.1,
} as const;

export type Dimension = keyof typeof WEIGHTS;

export type Highlight =
  | { kind: "sharedFavorite"; weight: number; film: Film }
  | { kind: "sharedFilm"; weight: number; film: Film }
  | { kind: "sharedDirector"; weight: number; director: string }
  | { kind: "directorCross"; weight: number; director: string; film: Film; side: "theyLoveYourFilm" | "youLoveTheirFilm" }
  | { kind: "samePick"; weight: number; film: Film }
  | { kind: "theirPickYourTaste"; weight: number; film: Film }
  | { kind: "yourPickTheirTaste"; weight: number; film: Film }
  | { kind: "sameLastWatch"; weight: number; film: Film; mine: number; theirs: number }
  | { kind: "sharedWatchlist"; weight: number; film: Film }
  | { kind: "sharedGenres"; weight: number; genres: GenreId[] }
  | { kind: "sharedEra"; weight: number; era: EraId }
  | { kind: "sharedVibe"; weight: number; vibe: VibeId };

export interface Compatibility {
  score: number;
  breakdown: Record<Dimension, number>;
  highlights: Highlight[];
  shared: {
    favorites: Film[];
    films: Film[];
    directors: string[];
    genres: GenreId[];
    eras: EraId[];
    vibes: VibeId[];
    /** BOTH WANT TO SEE: films on both watchlists, the instant "let's go watch this together". */
    watchlist: Film[];
  };
}

type Taste = Pick<
  Profile,
  "favorites" | "directors" | "genres" | "topFive" | "lastWatched" | "doubleFeature" | "eras" | "vibes" | "watchlist"
>;

/** Watchlist overlap bonus: each shared film adds this to the raw score, up to WATCHLIST_MAX films. */
export const WATCHLIST_BONUS = 0.015;
export const WATCHLIST_MAX = 3;

// ---------------------------------------------------------------------------
// Helpers

const GENRE_TO_VIBE: Partial<Record<GenreId, VibeId>> = {
  horror: "unsettling",
  romance: "romantic",
  scifi: "cerebral",
  experimental: "slow",
  comedy: "cozy",
  animation: "maximalist",
  drama: "melancholy",
  musical: "maximalist",
  thriller: "neon",
  crime: "neon",
  mystery: "cerebral",
  documentary: "cerebral",
  war: "melancholy",
  western: "maximalist",
  fantasy: "maximalist",
};

/** Films that represent someone's taste, with how strongly each one counts. */
function filmPool(p: Taste): Map<string, { film: Film; weight: number }> {
  const pool = new Map<string, { film: Film; weight: number }>();
  const add = (film: Film | undefined, weight: number) => {
    if (!film) return;
    const k = filmKey(film);
    const prev = pool.get(k);
    if (!prev || prev.weight < weight) pool.set(k, { film, weight });
  };
  p.favorites.forEach((f) => add(f, 1));
  p.topFive?.forEach((f) => add(f, 0.8));
  add(p.doubleFeature?.film, 0.6);
  if (p.lastWatched && p.lastWatched.rating >= 4) add(p.lastWatched.film, 0.5);
  return pool;
}

export function inferEras(p: Taste): EraId[] {
  if (p.eras?.length) return p.eras;
  const counts = new Map<EraId, number>();
  for (const f of p.favorites) counts.set(eraOfYear(f.year), (counts.get(eraOfYear(f.year)) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([e]) => e);
}

export function inferVibes(p: Taste): VibeId[] {
  if (p.vibes?.length) return p.vibes;
  const counts = new Map<VibeId, number>();
  const genres = [...p.genres, ...p.favorites.flatMap((f) => f.genres)];
  for (const g of genres) {
    const v = GENRE_TO_VIBE[g];
    if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([v]) => v);
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [k, v] of a) {
    na += v * v;
    dot += v * (b.get(k) ?? 0);
  }
  for (const v of b.values()) nb += v * v;
  if (!na || !nb) return 0;
  return dot / Math.sqrt(na * nb);
}

function jaccard<T>(a: T[], b: T[]): number {
  const A = new Set(a);
  const B = new Set(b);
  if (!A.size && !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

/** Diminishing returns: 1 shared thing is great, 4 is not 4× better. */
const saturate = (x: number, k: number) => 1 - Math.pow(k, x);

/** Live IMDb results can arrive without a director; two unknowns are not a match. */
const sameDirector = (a: string, b: string) => Boolean(a && b) && normalize(a) === normalize(b);

function eraVector(p: Taste): Map<string, number> {
  const v = new Map<string, number>();
  for (const f of [...p.favorites, ...(p.topFive ?? [])]) {
    const e = eraOfYear(f.year);
    v.set(e, (v.get(e) ?? 0) + 1);
  }
  for (const e of p.eras ?? []) v.set(e, (v.get(e) ?? 0) + 1.5);
  return v;
}

function genreVector(p: Taste): Map<string, number> {
  const v = new Map<string, number>();
  for (const g of p.genres) v.set(g, (v.get(g) ?? 0) + 2);
  for (const f of [...p.favorites, ...(p.topFive ?? [])]) for (const g of f.genres) v.set(g, (v.get(g) ?? 0) + 1);
  return v;
}

// ---------------------------------------------------------------------------
// Main entry point

export function computeCompatibility(me: Taste, them: Taste): Compatibility {
  const highlights: Highlight[] = [];

  // 1. Films ----------------------------------------------------------------
  const myPool = filmPool(me);
  const theirPool = filmPool(them);
  const myFavKeys = new Set(me.favorites.map(filmKey));
  const theirFavKeys = new Set(them.favorites.map(filmKey));

  const sharedFavorites: Film[] = [];
  const sharedFilms: Film[] = [];
  let filmSignal = 0;
  for (const [k, mine] of myPool) {
    const theirs = theirPool.get(k);
    if (!theirs) continue;
    if (myFavKeys.has(k) && theirFavKeys.has(k)) {
      sharedFavorites.push(mine.film);
      filmSignal += 1;
      highlights.push({ kind: "sharedFavorite", weight: 10, film: mine.film });
    } else {
      sharedFilms.push(mine.film);
      filmSignal += 0.5 * Math.max(mine.weight, theirs.weight);
      highlights.push({ kind: "sharedFilm", weight: 6, film: mine.film });
    }
  }

  // Soft overlap: different films by the same director in each other's Four.
  // Counted per director (not per film) so the score stays symmetric.
  const softDirectors = new Set<string>();
  for (const mf of me.favorites) {
    if (!mf.director || theirFavKeys.has(filmKey(mf))) continue;
    if (them.favorites.some((tf) => !myFavKeys.has(filmKey(tf)) && sameDirector(tf.director, mf.director))) softDirectors.add(normalize(mf.director));
  }
  filmSignal += Math.min(softDirectors.size, 3) * 0.25;
  const filmsScore = saturate(filmSignal, 0.5);

  // 2. Directors ------------------------------------------------------------
  const sharedDirectors = uniqueBy(
    me.directors.filter((d) => them.directors.some((t) => sameDirector(d, t))),
    normalize,
  );
  sharedDirectors.forEach((director) => highlights.push({ kind: "sharedDirector", weight: 9, director }));

  let crossSignal = 0;
  const crossSeen = new Set<string>();
  for (const d of them.directors) {
    if (sharedDirectors.some((s) => sameDirector(s, d))) continue;
    const myFilm = [...myPool.values()].find((x) => sameDirector(x.film.director, d));
    if (myFilm && !crossSeen.has(normalize(d))) {
      crossSeen.add(normalize(d));
      crossSignal += 1;
      highlights.push({ kind: "directorCross", weight: 5, director: d, film: myFilm.film, side: "theyLoveYourFilm" });
    }
  }
  for (const d of me.directors) {
    if (sharedDirectors.some((s) => sameDirector(s, d)) || crossSeen.has(normalize(d))) continue;
    const theirFilm = [...theirPool.values()].find((x) => sameDirector(x.film.director, d));
    if (theirFilm) {
      crossSeen.add(normalize(d));
      crossSignal += 1;
      highlights.push({ kind: "directorCross", weight: 5, director: d, film: theirFilm.film, side: "youLoveTheirFilm" });
    }
  }
  const directorsScore = saturate(sharedDirectors.length * 1.2 + crossSignal * 0.45, 0.5);

  // 3. Genres ---------------------------------------------------------------
  const sharedGenres = me.genres.filter((g) => them.genres.includes(g));
  const genresScore = 0.6 * Math.min(1, jaccard(me.genres, them.genres) * 1.6) + 0.4 * cosine(genreVector(me), genreVector(them));
  if (sharedGenres.length) highlights.push({ kind: "sharedGenres", weight: 3 + sharedGenres.length * 0.2, genres: sharedGenres.slice(0, 3) });

  // 4. Eras -----------------------------------------------------------------
  const erasScore = cosine(eraVector(me), eraVector(them));
  const myEras = inferEras(me);
  const theirEras = inferEras(them);
  const sharedEras = ERAS.map((e) => e.id).filter((e) => myEras.includes(e) && theirEras.includes(e));
  if (sharedEras[0]) highlights.push({ kind: "sharedEra", weight: 2.5, era: sharedEras[0] });

  // 5. Vibes ----------------------------------------------------------------
  const myVibes = inferVibes(me);
  const theirVibes = inferVibes(them);
  const sharedVibes = myVibes.filter((v) => theirVibes.includes(v));
  const vibesScore = Math.min(1, jaccard(myVibes, theirVibes) * 1.5);
  if (sharedVibes[0]) highlights.push({ kind: "sharedVibe", weight: 2, vibe: sharedVibes[0] });

  // Double Feature + last-watched bonuses (highlights + small film boost) -----
  let bonus = 0;
  const myPick = me.doubleFeature?.film;
  const theirPick = them.doubleFeature?.film;
  if (myPick && theirPick && filmKey(myPick) === filmKey(theirPick)) {
    highlights.push({ kind: "samePick", weight: 8.5, film: myPick });
    bonus += 0.04;
  } else {
    if (theirPick && myPool.has(filmKey(theirPick))) {
      highlights.push({ kind: "theirPickYourTaste", weight: 7, film: theirPick });
      bonus += 0.03;
    }
    if (myPick && theirPool.has(filmKey(myPick))) {
      highlights.push({ kind: "yourPickTheirTaste", weight: 7, film: myPick });
      bonus += 0.03;
    }
  }
  if (me.lastWatched && them.lastWatched && filmKey(me.lastWatched.film) === filmKey(them.lastWatched.film)) {
    highlights.push({
      kind: "sameLastWatch",
      weight: 4,
      film: me.lastWatched.film,
      mine: me.lastWatched.rating,
      theirs: them.lastWatched.rating,
    });
    bonus += 0.02 * (1 - Math.abs(me.lastWatched.rating - them.lastWatched.rating) / 4.5);
  }

  // BOTH WANT TO SEE: films neither has seen yet but both are waiting for.
  const theirWatch = new Set((them.watchlist ?? []).map(filmKey));
  const sharedWatchlist = uniqueBy((me.watchlist ?? []).filter((f) => theirWatch.has(filmKey(f))), filmKey);
  sharedWatchlist.forEach((film, i) => highlights.push({ kind: "sharedWatchlist", weight: 6.5 - i * 0.1, film }));
  bonus += Math.min(sharedWatchlist.length, WATCHLIST_MAX) * WATCHLIST_BONUS;

  const breakdown: Record<Dimension, number> = {
    films: filmsScore,
    directors: directorsScore,
    genres: genresScore,
    eras: erasScore,
    vibes: vibesScore,
  };
  const raw = (Object.keys(WEIGHTS) as Dimension[]).reduce((sum, d) => sum + WEIGHTS[d] * breakdown[d], 0) + bonus;

  // Calibrated so unrelated tastes land ~20–35%, kindred spirits 85–97%.
  const score = Math.round(Math.max(1, Math.min(99, 14 + raw * 100)));

  // Drop film-level duplicates (e.g. a sharedFilm that's also the double feature).
  highlights.sort((a, b) => b.weight - a.weight);

  return {
    score,
    breakdown,
    highlights: dedupeHighlights(highlights),
    shared: {
      favorites: sharedFavorites,
      films: sharedFilms,
      directors: sharedDirectors,
      genres: sharedGenres,
      eras: sharedEras,
      vibes: sharedVibes,
      watchlist: sharedWatchlist,
    },
  };
}

function dedupeHighlights(list: Highlight[]): Highlight[] {
  const seenFilms = new Set<string>();
  return list.filter((h) => {
    if ("film" in h && h.kind !== "directorCross") {
      const k = filmKey(h.film);
      if (seenFilms.has(k)) return false;
      seenFilms.add(k);
    }
    return true;
  });
}

// ---------------------------------------------------------------------------
// First-date film suggestion

export type DateFilmReason =
  | { kind: "bothDirector"; director: string }
  | { kind: "oneDirector"; director: string }
  | { kind: "sharedGenre"; genre: GenreId }
  | { kind: "pick"; film: Film }
  | { kind: "wildcard" };

export interface DateFilmSuggestion {
  film: Film;
  reason: DateFilmReason;
}

/**
 * Pick a film neither of you has in your Four that sits in your overlap:
 * a director you both love, a genre you share, an era you both live in.
 */
export function suggestFirstDateFilm(me: Taste, them: Taste, catalog: Film[]): DateFilmSuggestion | null {
  const exclude = new Set([...me.favorites, ...them.favorites].map(filmKey));
  if (me.lastWatched) exclude.add(filmKey(me.lastWatched.film));
  if (them.lastWatched) exclude.add(filmKey(them.lastWatched.film));
  const myEras = new Set(inferEras(me));
  const theirEras = new Set(inferEras(them));

  let best: DateFilmSuggestion | null = null;
  let bestScore = -Infinity;

  for (const film of catalog) {
    if (exclude.has(filmKey(film))) continue;
    let s = 0;
    let reason: DateFilmReason = { kind: "wildcard" };
    const iLove = me.directors.some((d) => sameDirector(d, film.director));
    const theyLove = them.directors.some((d) => sameDirector(d, film.director));
    if (iLove && theyLove) {
      s += 5;
      reason = { kind: "bothDirector", director: film.director };
    } else if (iLove || theyLove) {
      s += 1.8;
      reason = { kind: "oneDirector", director: film.director };
    }
    const sharedG = film.genres.filter((g) => me.genres.includes(g) && them.genres.includes(g));
    s += sharedG.length * 1.2;
    if (reason.kind === "wildcard" && sharedG[0]) reason = { kind: "sharedGenre", genre: sharedG[0] };
    const era = eraOfYear(film.year);
    if (myEras.has(era) && theirEras.has(era)) s += 1;
    else if (myEras.has(era) || theirEras.has(era)) s += 0.4;
    const isPick = [me.doubleFeature?.film, them.doubleFeature?.film].some((p) => p && filmKey(p) === filmKey(film));
    if (isPick) {
      s += 0.9;
      if (reason.kind !== "bothDirector") reason = { kind: "pick", film };
    }
    // Stable tiebreak so the suggestion doesn't flicker between renders.
    s += (filmKey(film).length % 7) * 0.001;
    if (s > bestScore) {
      bestScore = s;
      best = { film, reason };
    }
  }
  return best;
}
