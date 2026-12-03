import { inferEras, inferVibes, type Compatibility } from "./compatibility";
import { cityKey, sameCity } from "./locale-text";
import type { Filters, Profile } from "./types";

export function matchesFilters(p: Profile, compat: Compatibility | null, f: Filters): boolean {
  if (f.city && f.city !== "any" && !sameCity(p.city, f.city)) return false;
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
  return (
    (f.city && f.city !== "any" ? 1 : 0) +
    (f.mode !== "any" ? 1 : 0) +
    (f.genres.length ? 1 : 0) +
    (f.minScore > 0 ? 1 : 0) +
    (f.eras.length || f.vibes.length ? 1 : 0)
  );
}

/** Cities that actually have people in them, most populated first (one entry per city, whatever the spelling). */
export function candidateCities(profiles: Profile[]): { city: string; count: number }[] {
  const m = new Map<string, { city: string; count: number }>();
  for (const p of profiles) {
    const k = cityKey(p.city);
    if (!k) continue;
    const e = m.get(k);
    if (e) e.count++;
    else m.set(k, { city: p.city, count: 1 });
  }
  return [...m.values()].sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
}
