/**
 * IMDb public suggestion index (the endpoint behind imdb.com's search box).
 * No key, CORS-free when called from our route handler, returns title, year,
 * `tt…` id, top-billed cast and the official poster on Amazon's image CDN.
 *
 *   https://v3.sg.media-imdb.com/suggestion/titles/x/<query>.json
 *   https://v3.sg.media-imdb.com/suggestion/names/x/<query>.json
 *
 * Parsing is pure so it can be unit-tested against recorded payloads.
 */
import type { Film } from "../types";
import type { DirectorResult } from "./types";

const BASE = "https://v3.sg.media-imdb.com/suggestion";

export interface ImdbSuggestion {
  id: string;
  /** Title or name */
  l: string;
  /** Year */
  y?: number;
  /** Cast (titles) or "Profession, Known For (Year)" (names) */
  s?: string;
  q?: string;
  qid?: string;
  rank?: number;
  i?: { imageUrl: string; width?: number; height?: number };
}

/** Feature-length kinds we accept as films. */
const FILM_KINDS = new Set(["movie", "tvMovie", "video", "short", "tvShort"]);

/** IMDb's index wants a lowercase, accent-free slug. */
export function imdbQuerySlug(query: string): string {
  return encodeURIComponent(
    query
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/ı/g, "i")
      .toLowerCase()
      .replace(/[^a-z0-9½&' -]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60),
  );
}

export const imdbTitlesUrl = (query: string) => `${BASE}/titles/x/${imdbQuerySlug(query)}.json`;
export const imdbNamesUrl = (query: string) => `${BASE}/names/x/${imdbQuerySlug(query)}.json`;

export function imdbTitleToFilm(h: ImdbSuggestion): Film | null {
  if (!h.id?.startsWith("tt") || !h.l || !h.y) return null;
  if (h.qid && !FILM_KINDS.has(h.qid)) return null;
  return {
    id: `imdb-${h.id}`,
    title: h.l,
    year: h.y,
    director: "",
    genres: [],
    imdbId: h.id,
    posterUrl: h.i?.imageUrl,
    cast: h.s || undefined,
  };
}

/** "Director, The Grandmaster (2013)" → { role: "Director", knownFor: ["The Grandmaster (2013)"] } */
export function parseKnownFor(s: string | undefined): { role?: string; knownFor: string[] } {
  if (!s) return { knownFor: [] };
  const i = s.indexOf(", ");
  if (i < 0) return { role: s, knownFor: [] };
  return { role: s.slice(0, i), knownFor: [s.slice(i + 2)] };
}

export function imdbNameToDirector(h: ImdbSuggestion): DirectorResult | null {
  if (!h.id?.startsWith("nm") || !h.l) return null;
  const { role, knownFor } = parseKnownFor(h.s);
  return { id: h.id, name: h.l, imdbId: h.id, photo: h.i?.imageUrl, role, knownFor };
}

const CREW_ROLES = /^(director|writer|producer|cinematographer|editor)/i;

/** Filmmakers first, then everyone else, each group in IMDb's own relevance order. */
export function rankPeople(people: DirectorResult[]): DirectorResult[] {
  const crew = people.filter((p) => p.role && CREW_ROLES.test(p.role));
  const rest = people.filter((p) => !crew.includes(p));
  return [...crew, ...rest];
}

/** The `d` array of a suggestion payload; anything else (outage page, schema change) reads as empty. */
function suggestions(payload: unknown): ImdbSuggestion[] {
  const d = (payload as { d?: unknown } | null)?.d;
  return Array.isArray(d) ? d.filter((h): h is ImdbSuggestion => typeof h === "object" && h !== null) : [];
}

export function parseTitles(payload: unknown): Film[] {
  return suggestions(payload)
    .map(imdbTitleToFilm)
    .filter((f): f is Film => f !== null);
}

export function parseNames(payload: unknown): DirectorResult[] {
  return rankPeople(suggestions(payload).map(imdbNameToDirector).filter((p): p is DirectorResult => p !== null));
}
