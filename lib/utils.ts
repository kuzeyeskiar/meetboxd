import type { Film, Locale, LocalizedText } from "./types";

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** Resolve seed (bilingual) or user (plain) text for the current locale. */
export function lt(text: LocalizedText | undefined, locale: Locale): string {
  if (!text) return "";
  return typeof text === "string" ? text : text[locale] ?? text.en;
}

/** Lower-case, accent-free, punctuation-free — for search and fuzzy equality. */
export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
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


export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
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

/** Pick an editorial poster palette for films that come from TMDB without one. */
export function paletteFor(seed: string): Pick<Film, "palette" | "motif"> {
  const palettes: Film["palette"][] = [
    { bg: "#1F2A33", fg: "#F4F1EA", accent: "#FF8000" },
    { bg: "#2A1D18", fg: "#F2E3C8", accent: "#C9A227" },
    { bg: "#E9E3D5", fg: "#161A1D", accent: "#C8302C" },
    { bg: "#16302B", fg: "#E8F0E4", accent: "#00E054" },
    { bg: "#13233A", fg: "#EAF2F8", accent: "#40BCF4" },
    { bg: "#3A1418", fg: "#F6E6DA", accent: "#E7A83A" },
    { bg: "#F2C230", fg: "#1A1A1A", accent: "#2E5FB8" },
    { bg: "#101010", fg: "#ECECEC", accent: "#9AB0C4" },
  ];
  const motifs: Film["motif"][] = ["sun", "split", "bands", "grid", "diagonal", "frame", "orbit", "stack"];
  const h = hash(seed);
  return { palette: palettes[h % palettes.length]!, motif: motifs[(h >>> 8) % motifs.length]! };
}

/** RFC 4122 v4 id — valid as a Postgres uuid, so ids survive a move to Supabase. */
export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
