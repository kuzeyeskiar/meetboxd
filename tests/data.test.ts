import { describe, expect, it } from "vitest";
import { FILMS, film } from "@/data/films";
import { SEED_PROFILES } from "@/data/profiles";
import { GENRES } from "@/data/taxonomy";

describe("seed data", () => {
  it("ships 60+ catalog films with unique ids and full palettes", () => {
    expect(FILMS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(FILMS.map((f) => f.id)).size).toBe(FILMS.length);
    for (const f of FILMS) {
      expect(f.palette.bg).toMatch(/^#[0-9A-F]{6}$/i);
      expect(f.palette.fg).toMatch(/^#[0-9A-F]{6}$/i);
      expect(f.palette.accent).toMatch(/^#[0-9A-F]{6}$/i);
      expect(f.genres.length).toBeGreaterThan(0);
      expect(f.director).not.toBe("");
    }
  });

  it("throws on unknown catalog ids so seeds can't reference missing films", () => {
    expect(() => film("not-a-film")).toThrow();
  });

  it("has 14 complete, distinct cinephile profiles", () => {
    expect(SEED_PROFILES).toHaveLength(14);
    expect(new Set(SEED_PROFILES.map((p) => p.id)).size).toBe(14);
    expect(new Set(SEED_PROFILES.map((p) => p.username)).size).toBe(14);
    const genreIds = new Set(GENRES.map((g) => g.id));
    for (const p of SEED_PROFILES) {
      expect(p.favorites).toHaveLength(4);
      expect(p.directors).toHaveLength(3);
      expect(p.age).toBeGreaterThanOrEqual(18);
      expect(p.hotTake).toBeTruthy();
      expect(p.lastWatched!.rating % 0.5).toBe(0);
      expect(p.doubleFeature).toBeTruthy();
      for (const g of p.genres) expect(genreIds.has(g)).toBe(true);
      // bilingual content
      for (const text of [p.bio, p.hotTake]) {
        expect(typeof text === "object" && text.en && text.tr).toBeTruthy();
      }
      expect(p.persona!.lines.en.length).toBe(p.persona!.lines.tr.length);
    }
  });

  it("covers every mode", () => {
    const modes = new Set(SEED_PROFILES.map((p) => p.mode));
    expect(modes).toEqual(new Set(["date", "buddy", "both"]));
  });
});
