import type { Film, Locale, LocalizedText } from "./types";

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** Resolve seed (bilingual) or user (plain) text for the current locale. */
export function lt(text: LocalizedText | undefined, locale: Locale): string {
  if (!text) return "";
  return typeof text === "string" ? text : text[locale] ?? text.en;
}

/** Letters that don't decompose under NFD: Turkish dotless ı, Polish ł, Nordic ø/æ, German ß. */
export function foldLetters(s: string): string {
  return s.replace(/ı/g, "i").replace(/İ/g, "I").replace(/[łŁ]/g, (c) => (c === "ł" ? "l" : "L")).replace(/ø/g, "o").replace(/Ø/g, "O").replace(/æ/g, "ae").replace(/Æ/g, "AE").replace(/ß/g, "ss");
}

/** Lower-case, accent-free, punctuation-free — for search and fuzzy equality. */
export function normalize(s: string): string {
  return foldLetters(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9½]+/g, " ")
    .trim();
}

/**
 * Stable identity for a film across sources: a catalog film and the same
 * movie from TMDB compare equal.
 */
export function filmKey(f: Pick<Film, "title" | "year">): string {
  return `${normalize(f.title)}|${f.year}`;
}

/** FNV-1a — tiny deterministic hash for seeded "randomness". */
export function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministic 0..1 value from a string seed. */
export function seeded(input: string): number {
  return (hash(input) % 10_000) / 10_000;
}


/** "★★★★½" for 4.5 */
export function starString(rating: number): string {
  const full = Math.floor(rating);
  return "★".repeat(full) + (rating - full >= 0.5 ? "½" : "");
}

export function uniqueBy<T>(items: T[], key: (t: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((t) => {
    const k = key(t);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}


/** RFC 4122 v4 id — valid as a Postgres uuid, so ids survive a move to Supabase. */
export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
