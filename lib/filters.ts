import { inferEras, inferVibes, type Compatibility } from "./compatibility";
import type { Filters, Profile } from "./types";

export function matchesFilters(p: Profile, compat: Compatibility | null, f: Filters): boolean {
  if (f.mode !== "any") {
    if (f.mode === "both" ? p.mode !== "both" : p.mode !== f.mode && p.mode !== "both") return false;
  }
  if (f.genres.length) {
    const genres = new Set([...p.genres, ...p.favorites.flatMap((x) => x.genres)]);
    if (!f.genres.some((g) => genres.has(g))) return false;
  }
  if (f.minScore > 0 && (compat?.score ?? 0) < f.minScore) return false;
  if (f.eras.length && !inferEras(p).some((e) => f.eras.includes(e))) return false;
  if (f.vibes.length && !inferVibes(p).some((v) => f.vibes.includes(v))) return false;
  return true;
}

export function activeFilterCount(f: Filters): number {
  return (f.mode !== "any" ? 1 : 0) + (f.genres.length ? 1 : 0) + (f.minScore > 0 ? 1 : 0) + (f.eras.length || f.vibes.length ? 1 : 0);
}
