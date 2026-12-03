/**
 * Letterboxd data importer.
 *
 * Input: the official export (`letterboxd-<user>-<date>.zip`, Settings → Import
 * & Export) or any of its CSVs on their own: `profile.csv`, `ratings.csv`,
 * `diary.csv`, `watched.csv`, `watchlist.csv`, `reviews.csv`, `likes/films.csv`.
 *
 * Output: a taste profile in Meetboxd's own shape (Four Favorites, Top Five,
 * Last Watched with its half-star rating, Watchlist, auteurs, genres, eras),
 * every film matched against the curated catalog first. Films the catalog
 * doesn't know can then be resolved to real IMDb posters through
 * `/api/cinema/search` with `resolveImportFilms`.
 *
 * Everything here is pure and runs client-side: the export never leaves the
 * browser.
 */
import { FILMS } from "@/data/films";
import { eraOfYear } from "@/data/taxonomy";
import { canonicalCity } from "../locale-text";
import type { EraId, Film, GenreId, RatedFilm } from "../types";
import { filmKey, normalize, uniqueBy } from "../utils";
import { parseCsvRecords } from "./csv";
import { looksLikeZip, readZip } from "./zip";

export type LetterboxdFileKind = "profile" | "ratings" | "diary" | "watched" | "watchlist" | "likes" | "reviews";

type Row = Record<string, string>;

export interface LetterboxdData {
  profile: Row | null;
  ratings: Row[];
  diary: Row[];
  watched: Row[];
  watchlist: Row[];
  likes: Row[];
  reviews: Row[];
  /** Recognised files, in the order they were read. */
  files: string[];
}

export interface ImportStats {
  diary: number;
  ratings: number;
  watched: number;
  watchlist: number;
  likes: number;
  reviews: number;
  favorites: number;
  /** Distinct films in the export that matched the curated catalog. */
  matched: number;
  /** Distinct films in the export. */
  films: number;
  directors: number;
}

export type ImportWarning = "no-profile" | "favorites-inferred" | "no-ratings" | "no-diary" | "no-watchlist";

export interface LetterboxdImport {
  identity: { displayName?: string; username?: string; letterboxd?: string; city?: string; bio?: string };
  favorites: Film[];
  topFive: Film[];
  watchlist: Film[];
  lastWatched?: RatedFilm;
  directors: string[];
  genres: GenreId[];
  eras: EraId[];
  stats: ImportStats;
  warnings: ImportWarning[];
}

export class LetterboxdImportError extends Error {
  constructor(public readonly code: "empty" | "unrecognised" | "unreadable") {
    super(code);
    this.name = "LetterboxdImportError";
  }
}

// ---------------------------------------------------------------------------
// Reading files

/** Which export file a path is, by its name (folder prefixes are ignored except `likes/`). */
export function classifyFile(path: string): LetterboxdFileKind | null {
  const p = path.replace(/\\/g, "/").toLowerCase();
  const base = p.split("/").pop() ?? "";
  if (!base.endsWith(".csv")) return null;
  if (p.includes("deleted/") || p.includes("lists/") || p.includes("orphaned/")) return null;
  if (base === "films.csv" && (p.includes("likes/") || !p.includes("/"))) return "likes";
  if (base === "likes.csv" || base === "liked-films.csv") return "likes";
  const kinds: Record<string, LetterboxdFileKind> = {
    "profile.csv": "profile",
    "ratings.csv": "ratings",
    "diary.csv": "diary",
    "watched.csv": "watched",
    "watchlist.csv": "watchlist",
    "reviews.csv": "reviews",
  };
  return kinds[base] ?? null;
}

export interface InputFile {
  name: string;
  data: Uint8Array | string;
}

const decoder = () => new TextDecoder("utf-8");

/** Unpack zips, parse every recognised CSV. Throws `LetterboxdImportError` when nothing usable is found. */
export async function readLetterboxdFiles(files: InputFile[]): Promise<LetterboxdData> {
  const out: LetterboxdData = { profile: null, ratings: [], diary: [], watched: [], watchlist: [], likes: [], reviews: [], files: [] };
  if (!files.length) throw new LetterboxdImportError("empty");

  const queue: InputFile[] = [...files];
  for (let f = queue.shift(); f; f = queue.shift()) {
    const bytes = typeof f.data === "string" ? null : f.data;
    if (f.name.toLowerCase().endsWith(".zip") || (bytes && looksLikeZip(bytes))) {
      if (!bytes) continue;
      try {
        queue.push(...(await readZip(bytes)));
      } catch {
        throw new LetterboxdImportError("unreadable");
      }
      continue;
    }
    const kind = classifyFile(f.name);
    if (!kind) continue;
    const text = typeof f.data === "string" ? f.data : decoder().decode(f.data);
    const rows = parseCsvRecords(text);
    if (kind === "profile") out.profile = rows[0] ?? null;
    else out[kind].push(...rows);
    out.files.push(f.name);
  }
  if (!out.files.length) throw new LetterboxdImportError("unrecognised");
  return out;
}

/** Browser `File`s → `InputFile`s. */
export async function fromBrowserFiles(files: File[]): Promise<InputFile[]> {
  return Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })));
}

// ---------------------------------------------------------------------------
// Matching

const LB_PREFIX = "letterboxd-";

/** True for a film the catalog didn't know (a candidate for live resolution). */
export const isUnresolved = (f: Film) => f.id.startsWith(LB_PREFIX) && !f.posterUrl;

function buildIndex(catalog: Film[]) {
  const byKey = new Map<string, Film>();
  for (const f of catalog) {
    byKey.set(filmKey(f), f);
    if (f.originalTitle) byKey.set(filmKey({ title: f.originalTitle, year: f.year }), f);
  }
  return byKey;
}

const DEFAULT_INDEX = buildIndex(FILMS);

/** Catalog film for a Letterboxd `(Name, Year)`, allowing a year of drift between databases. */
export function matchCatalog(title: string, year: number, index = DEFAULT_INDEX): Film | undefined {
  for (const y of [year, year - 1, year + 1]) {
    const hit = index.get(filmKey({ title, year: y }));
    if (hit) return hit;
  }
  return undefined;
}

function placeholder(title: string, year: number): Film {
  return { id: `${LB_PREFIX}${normalize(title).replace(/\s+/g, "-")}-${year}`, title, year, director: "", genres: [] };
}

// ---------------------------------------------------------------------------
// Extraction

interface Entry {
  key: string;
  film: Film;
  matched: boolean;
  uri: string[];
  rating?: number;
  ratedAt?: string;
  liked: boolean;
  watchlistedAt?: string;
}

const validRating = (raw: string | undefined): number | undefined => {
  const n = Number(raw);
  return raw && Number.isFinite(n) && n >= 0.5 && n <= 5 && Math.round(n * 2) === n * 2 ? n : undefined;
};

const cleanText = (s: string) =>
  s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const sanitizeUsername = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, "")
    .slice(0, 20);

/** Favorite Films in profile.csv: a list of film URIs (`https://boxd.it/2bfK, …`). */
function splitUris(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter((s) => /^https?:\/\//.test(s));
}

const byDesc = <T,>(get: (x: T) => number | string | undefined) => (a: T, b: T) => {
  const x = get(a) ?? "";
  const y = get(b) ?? "";
  return x < y ? 1 : x > y ? -1 : 0;
};

export function extractTaste(data: LetterboxdData, catalog: Film[] = FILMS): LetterboxdImport {
  const index = catalog === FILMS ? DEFAULT_INDEX : buildIndex(catalog);
  const entries = new Map<string, Entry>();
  const byUri = new Map<string, Entry>();

  const entryFor = (row: Row): Entry | null => {
    const title = (row.Name ?? "").trim();
    const year = Number(row.Year);
    if (!title || !Number.isFinite(year) || year < 1870) return null;
    const hit = matchCatalog(title, year, index);
    const key = hit ? filmKey(hit) : filmKey({ title, year });
    let e = entries.get(key);
    if (!e) {
      e = { key, film: hit ?? placeholder(title, year), matched: Boolean(hit), uri: [], liked: false };
      entries.set(key, e);
    }
    const uri = row["Letterboxd URI"];
    if (uri && !e.uri.includes(uri)) {
      e.uri.push(uri);
      byUri.set(uri, e);
    }
    return e;
  };

  for (const r of data.watched) entryFor(r);
  for (const r of data.ratings) {
    const e = entryFor(r);
    const rating = validRating(r.Rating);
    if (e && rating !== undefined && (!e.ratedAt || (r.Date ?? "") >= e.ratedAt)) {
      e.rating = rating;
      e.ratedAt = r.Date ?? "";
    }
  }
  for (const r of data.likes) {
    const e = entryFor(r);
    if (e) e.liked = true;
  }
  for (const r of data.watchlist) {
    const e = entryFor(r);
    if (e) e.watchlistedAt = r.Date || "0000";
  }

  // Diary + reviews: entry URIs point at the log, not the film, so don't index them.
  type Logged = { e: Entry; rating?: number; watched: string };
  const logs: Logged[] = [];
  for (const r of [...data.diary, ...data.reviews]) {
    const title = (r.Name ?? "").trim();
    const year = Number(r.Year);
    if (!title || !year) continue;
    const e = entryFor({ Name: title, Year: r.Year! });
    if (!e) continue;
    const rating = validRating(r.Rating);
    if (rating !== undefined && e.rating === undefined) e.rating = rating;
    logs.push({ e, rating, watched: r["Watched Date"] || r.Date || "" });
  }

  const warnings: ImportWarning[] = [];
  if (!data.profile) warnings.push("no-profile");
  if (!data.ratings.length && !logs.some((l) => l.rating)) warnings.push("no-ratings");
  if (!data.diary.length) warnings.push("no-diary");
  if (!data.watchlist.length) warnings.push("no-watchlist");

  // 1. Four Favorites: profile.csv first, then the best-rated / liked films.
  const fromProfile = splitUris(data.profile?.["Favorite Films"])
    .map((u) => byUri.get(u))
    .filter((e): e is Entry => Boolean(e));
  const ranked = [...entries.values()]
    .filter((e) => e.rating !== undefined || e.liked)
    .sort((a, b) => (b.rating ?? 3.75) - (a.rating ?? 3.75) || Number(b.liked) - Number(a.liked) || byDesc<Entry>((x) => x.ratedAt)(a, b) || a.key.localeCompare(b.key));
  const favorites = uniqueBy([...fromProfile, ...ranked.filter((e) => (e.rating ?? 0) >= 4 || (e.rating === undefined && e.liked))], (e) => e.key).slice(0, 4);
  if (fromProfile.length < 4 && favorites.length > fromProfile.length) warnings.push("favorites-inferred");
  const favKeys = new Set(favorites.map((e) => e.key));

  // 2. Top Five: the next highest-rated films.
  const topFive = ranked.filter((e) => !favKeys.has(e.key) && e.rating !== undefined && e.rating >= 3.5).slice(0, 5);

  // 3. Last Watched: the latest *rated* diary entry, with its exact half-star rating.
  const lastLog = logs.filter((l) => l.rating !== undefined).sort(byDesc<Logged>((l) => l.watched))[0];
  const lastWatched = lastLog ? { film: lastLog.e.film, rating: lastLog.rating! } : undefined;

  // 4. Watchlist: most recently added first, up to 8.
  const watchlist = [...entries.values()]
    .filter((e) => e.watchlistedAt && !favKeys.has(e.key))
    .sort(byDesc<Entry>((e) => e.watchlistedAt))
    .slice(0, 8);

  // 5. Auteurs, genres, eras from the films they love (catalog matches carry director + genres).
  const loved = uniqueBy(
    [...favorites.map((e) => ({ e, w: 5 })), ...ranked.filter((e) => (e.rating ?? 0) >= 4 || e.liked).map((e) => ({ e, w: e.rating ?? 3.5 }))],
    (x) => x.e.key,
  ).filter((x) => x.e.matched);
  const tally = <K extends string>(pairs: [K, number][], n: number): K[] => {
    const m = new Map<K, number>();
    for (const [k, w] of pairs) if (k) m.set(k, (m.get(k) ?? 0) + w);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([k]) => k);
  };
  const directors = tally(loved.map((x) => [x.e.film.director, x.w] as [string, number]), 3);
  const genres = tally(loved.flatMap((x) => x.e.film.genres.map((g) => [g, x.w] as [GenreId, number])), 4);
  const eras = tally(loved.map((x) => [eraOfYear(x.e.film.year), x.w] as [EraId, number]), 2);

  // Identity from profile.csv.
  const p = data.profile;
  const given = cleanText(p?.["Given Name"] ?? "");
  const family = cleanText(p?.["Family Name"] ?? "");
  const lbUser = (p?.Username ?? "").trim();
  const identity: LetterboxdImport["identity"] = {};
  if (given || family || lbUser) identity.displayName = [given, family].filter(Boolean).join(" ") || lbUser;
  if (lbUser) {
    identity.letterboxd = lbUser.replace(/[^A-Za-z0-9_]/g, "").slice(0, 40);
    const u = sanitizeUsername(lbUser);
    if (u.length >= 3) identity.username = u;
  }
  const location = cleanText(p?.Location ?? "");
  if (location) identity.city = canonicalCity(location).slice(0, 80);
  const bio = cleanText(p?.Bio ?? "");
  if (bio) identity.bio = bio.slice(0, 240);

  const all = [...entries.values()];
  return {
    identity,
    favorites: favorites.map((e) => e.film),
    topFive: topFive.map((e) => e.film),
    watchlist: watchlist.map((e) => e.film),
    lastWatched,
    directors,
    genres,
    eras,
    stats: {
      diary: data.diary.length,
      ratings: data.ratings.length,
      watched: data.watched.length,
      watchlist: data.watchlist.length,
      likes: data.likes.length,
      reviews: data.reviews.length,
      favorites: favorites.length,
      matched: all.filter((e) => e.matched).length,
      films: all.length,
      directors: directors.length,
    },
    warnings,
  };
}

// ---------------------------------------------------------------------------
// Live resolution (posters for films outside the catalog)

export type FilmSearch = (title: string, year: number) => Promise<Film[]>;

/** Best live hit for a Letterboxd title: same normalized title, closest year (±1). */
export function pickLiveMatch(title: string, year: number, results: Film[]): Film | undefined {
  const t = normalize(title);
  const same = results.filter((f) => normalize(f.title) === t || (f.originalTitle && normalize(f.originalTitle) === t));
  return same.find((f) => f.year === year) ?? same.find((f) => Math.abs(f.year - year) <= 1);
}

/**
 * Replace catalog misses in the picks that show on a profile (favorites, top
 * five, last watched, watchlist) with live results that carry a real poster.
 * Runs a few lookups at a time; misses are kept as they are.
 */
export async function resolveImportFilms(
  imp: LetterboxdImport,
  search: FilmSearch,
  onProgress?: (done: number, total: number) => void,
  concurrency = 4,
): Promise<LetterboxdImport> {
  const picks = uniqueBy([...imp.favorites, ...imp.topFive, ...(imp.lastWatched ? [imp.lastWatched.film] : []), ...imp.watchlist].filter(isUnresolved), (f) => f.id);
  const resolved = new Map<string, Film>();
  let done = 0;
  onProgress?.(0, picks.length);
  const queue = [...picks];
  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        try {
          const hit = pickLiveMatch(f.title, f.year, await search(f.title, f.year));
          if (hit) resolved.set(f.id, hit);
        } catch {
          /* keep the placeholder */
        }
        onProgress?.(++done, picks.length);
      }
    }),
  );
  const swap = (f: Film) => resolved.get(f.id) ?? f;
  return {
    ...imp,
    favorites: imp.favorites.map(swap),
    topFive: imp.topFive.map(swap),
    watchlist: imp.watchlist.map(swap),
    lastWatched: imp.lastWatched ? { ...imp.lastWatched, film: swap(imp.lastWatched.film) } : undefined,
  };
}
