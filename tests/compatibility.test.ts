import { describe, expect, it } from "vitest";
import { FILMS, film } from "@/data/films";
import { SAMPLE_PROFILE_DRAFT, SEED_PROFILES } from "@/data/profiles";
import { computeCompatibility, suggestFirstDateFilm } from "@/lib/compatibility";
import type { Profile } from "@/lib/types";

const seed = (id: string) => SEED_PROFILES.find((p) => p.id === id)!;
const me = { ...SAMPLE_PROFILE_DRAFT } as unknown as Profile;

describe("computeCompatibility", () => {
  it("returns a bounded integer score and 0–1 breakdown", () => {
    for (const a of SEED_PROFILES)
      for (const b of SEED_PROFILES) {
        const c = computeCompatibility(a, b);
        expect(Number.isInteger(c.score)).toBe(true);
        expect(c.score).toBeGreaterThanOrEqual(1);
        expect(c.score).toBeLessThanOrEqual(99);
        for (const v of Object.values(c.breakdown)) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1.0001);
        }
      }
  });

  it("rewards films on both watchlists and reports them as BOTH WANT TO SEE", () => {
    const a = seed("elif");
    const b = { ...seed("emre") };
    const base = computeCompatibility(a, { ...b, watchlist: [] });
    const withOverlap = computeCompatibility(a, b);
    // Elif and Emre both want to see About Dry Grasses, La Chimera and Oslo, August 31st.
    expect(withOverlap.shared.watchlist.map((f) => f.id).sort()).toEqual(["about-dry-grasses", "la-chimera", "oslo-august-31st"]);
    expect(withOverlap.score).toBeGreaterThan(base.score);
    expect(withOverlap.highlights.some((h) => h.kind === "sharedWatchlist")).toBe(true);
    expect(base.shared.watchlist).toEqual([]);
  });

  it("caps the watchlist bonus so it can't outweigh real taste", () => {
    const wl = FILMS.slice(0, 8);
    const a = { ...seed("mert"), watchlist: wl };
    const b = { ...seed("lena"), watchlist: wl };
    const none = computeCompatibility({ ...a, watchlist: [] }, { ...b, watchlist: [] }).score;
    expect(computeCompatibility(a, b).score - none).toBeLessThanOrEqual(5);
  });

  it("is symmetric on the score", () => {
    for (const a of SEED_PROFILES.slice(0, 6))
      for (const b of SEED_PROFILES.slice(6)) expect(computeCompatibility(a, b).score).toBe(computeCompatibility(b, a).score);
  });

  it("ranks kindred spirits far above unrelated tastes", () => {
    const defne = computeCompatibility(me, seed("defne")); // shares Wong Kar-wai + In the Mood for Love
    const lena = computeCompatibility(me, seed("lena")); // horror only
    expect(defne.score).toBeGreaterThan(75);
    expect(lena.score).toBeLessThan(40);
    expect(defne.score - lena.score).toBeGreaterThan(40);
  });

  it("produces readable common ground: shared favorites and directors", () => {
    const c = computeCompatibility(me, seed("defne"));
    expect(c.shared.favorites.map((f) => f.id)).toContain("in-the-mood-for-love");
    expect(c.shared.directors).toContain("Wong Kar-wai");
    const kinds = c.highlights.map((h) => h.kind);
    expect(kinds).toContain("sharedFavorite");
    expect(kinds).toContain("sharedDirector");
    // Highlights are sorted by importance
    const weights = c.highlights.map((h) => h.weight);
    expect([...weights].sort((a, b) => b - a)).toEqual(weights);
  });

  it("treats the same film from TMDB and the catalog as equal", () => {
    const tmdbCopy = { ...film("stalker"), id: "tmdb-1398", posterUrl: "https://image.tmdb.org/x.jpg" };
    const a = { ...me, favorites: [tmdbCopy, ...me.favorites.slice(1)] };
    const c = computeCompatibility(a, seed("mert"));
    expect(c.shared.favorites.map((f) => f.title)).toContain("Stalker");
  });

  it("finds cross-director links (you love Tarkovsky, their Four has Stalker)", () => {
    const c = computeCompatibility(seed("theo"), seed("mert"));
    expect(c.shared.directors).toContain("Andrei Tarkovsky");
  });

  it("scores identical profiles very high", () => {
    const d = seed("defne");
    expect(computeCompatibility(d, d).score).toBeGreaterThanOrEqual(95);
  });
});

describe("suggestFirstDateFilm", () => {
  it("never suggests a film already in either Four Favorites", () => {
    for (const p of SEED_PROFILES) {
      const s = suggestFirstDateFilm(me, p, FILMS)!;
      expect(s).toBeTruthy();
      const four = [...me.favorites, ...p.favorites].map((f) => f.id);
      expect(four).not.toContain(s.film.id);
    }
  });

  it("prefers a director you both love", () => {
    const s = suggestFirstDateFilm(me, seed("defne"), FILMS)!;
    expect(s.reason.kind).toBe("bothDirector");
    expect(s.film.director).toBe("Wong Kar-wai");
  });
});
