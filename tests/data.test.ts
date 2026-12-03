import { describe, expect, it } from "vitest";
import { FILMS, film } from "@/data/films";
import { SAMPLE_PROFILE_DRAFT, SEED_PROFILES } from "@/data/profiles";
import { DIRECTORS, GENRES, directorByName } from "@/data/taxonomy";

const AMAZON = /^https:\/\/m\.media-amazon\.com\/images\/M\/[A-Za-z0-9@._,-]+\.(jpg|png)$/;
const UNSPLASH = /^https:\/\/images\.unsplash\.com\/photo-\d+-[0-9a-f]+$/;

describe("film catalog", () => {
  it("ships 140+ real films with unique ids, IMDb ids, posters and ratings", () => {
    expect(FILMS.length).toBeGreaterThanOrEqual(140);
    expect(new Set(FILMS.map((f) => f.id)).size).toBe(FILMS.length);
    expect(new Set(FILMS.map((f) => f.imdbId)).size).toBe(FILMS.length);
    for (const f of FILMS) {
      expect(f.imdbId).toMatch(/^tt\d{7,8}$/);
      expect(f.posterUrl).toMatch(AMAZON);
      expect(f.imdbRating).toBeGreaterThanOrEqual(1);
      expect(f.imdbRating).toBeLessThanOrEqual(10);
      expect(f.runtime).toBeGreaterThan(60);
      expect(f.year).toBeGreaterThanOrEqual(1900);
      expect(f.year).toBeLessThanOrEqual(2026);
      for (const g of f.genres) expect(GENRES.map((x) => x.id)).toContain(g);
      expect(f.genres.length).toBeGreaterThan(0);
      expect(f.director).not.toBe("");
      expect(f).not.toHaveProperty("palette");
    }
  });

  it("ships 16:9 trailer stills for the NOW SCREENING strip, all on the IMDb CDN", () => {
    const withStills = FILMS.filter((f) => f.still);
    expect(withStills.length).toBeGreaterThanOrEqual(24);
    for (const f of withStills) expect(f.still).toMatch(AMAZON);
    for (const id of ["in-the-mood-for-love", "portrait-of-a-lady-on-fire", "past-lives", "aftersun", "chungking-express", "cleo-from-5-to-7"])
      expect(film(id).still, id).toBeTruthy();
  });

  it("matches known IMDb ids", () => {
    expect(film("in-the-mood-for-love").imdbId).toBe("tt0118694");
    expect(film("stalker").imdbId).toBe("tt0079944");
    expect(film("parasite").imdbId).toBe("tt6751668");
  });

  it("carries a real Turkish cinema canon with original titles", () => {
    const turkish = FILMS.filter((f) => f.country === "Türkiye");
    expect(turkish.length).toBeGreaterThanOrEqual(18);
    for (const id of ["winter-sleep", "distant", "the-wild-pear-tree", "about-dry-grasses", "yol", "innocence", "dry-summer", "my-father-and-my-son", "burning-days"])
      expect(film(id).country, id).toBe("Türkiye");
    expect(film("winter-sleep").originalTitle).toBe("Kış Uykusu");
    expect(film("the-wild-pear-tree").originalTitle).toBe("Ahlat Ağacı");
    expect(film("head-on").originalTitle).toBe("Duvara Karşı");
    for (const f of FILMS.filter((x) => x.originalTitle)) expect(f.originalTitle!.trim()).not.toBe("");
  });

  it("includes the modern and cult world-cinema touchstones", () => {
    for (const id of ["la-chimera", "perfect-days", "decision-to-leave", "anatomy-of-a-fall", "the-zone-of-interest", "drive-my-car", "the-worst-person-in-the-world", "taste-of-cherry", "a-separation", "la-haine", "before-sunrise", "before-sunset", "possession", "love-exposure"])
      expect(() => film(id), id).not.toThrow();
    expect(film("drive-my-car").imdbId).toBe("tt14039582");
    expect(film("perfect-days").director).toBe("Wim Wenders");
  });

  it("throws on unknown catalog ids so seeds can't reference missing films", () => {
    expect(() => film("not-a-film")).toThrow();
  });
});

describe("directors", () => {
  it("has a portrait, IMDb id and signature films for every director the catalog and seeds use", () => {
    const names = new Set([...FILMS.map((f) => f.director), ...SEED_PROFILES.flatMap((p) => p.directors)]);
    for (const name of names) {
      const d = directorByName(name);
      expect(d, name).toBeTruthy();
      expect(d!.imdbId).toMatch(/^nm\d{7,8}$/);
      if (d!.photo) expect(d!.photo).toMatch(AMAZON);
      expect(d!.knownFor.length).toBeGreaterThanOrEqual(2);
    }
    expect(new Set(DIRECTORS.map((d) => d.imdbId)).size).toBe(DIRECTORS.length);
    // Almost every auteur has an IMDb portrait; the rare exception renders as a name-only tile.
    expect(DIRECTORS.filter((d) => d.photo).length).toBeGreaterThanOrEqual(DIRECTORS.length - 2);
  });

  it("indexes the Turkish and international auteurs", () => {
    expect(DIRECTORS.length).toBeGreaterThanOrEqual(90);
    for (const name of ["Nuri Bilge Ceylan", "Zeki Demirkubuz", "Fatih Akın", "Metin Erksan", "Emin Alper", "Abbas Kiarostami", "Asghar Farhadi", "Joachim Trier", "Kiyoshi Kurosawa", "Ryusuke Hamaguchi", "Alice Rohrwacher"])
      expect(directorByName(name), name).toBeTruthy();
    expect(directorByName("fatih akin")?.name).toBe("Fatih Akın");
  });

  it("looks names up without caring about case or accents", () => {
    expect(directorByName("yasujiro ozu")?.name).toBe("Yasujirō Ozu");
    expect(directorByName("WONG KAR-WAI")?.imdbId).toBe("nm0939182");
  });
});

describe("seed profiles", () => {
  it("has 24 complete, distinct cinephiles, each with a unique portrait", () => {
    expect(SEED_PROFILES).toHaveLength(24);
    expect(new Set(SEED_PROFILES.map((p) => p.id)).size).toBe(24);
    expect(new Set(SEED_PROFILES.map((p) => p.username)).size).toBe(24);
    expect(new Set(SEED_PROFILES.map((p) => p.photo)).size).toBe(24);
    const genreIds = new Set(GENRES.map((g) => g.id));
    for (const p of SEED_PROFILES) {
      expect(p.photo).toMatch(UNSPLASH);
      expect(p).not.toHaveProperty("accent");
      expect(p.favorites).toHaveLength(4);
      expect(p.directors).toHaveLength(3);
      expect(p.age).toBeGreaterThanOrEqual(18);
      expect(p.hotTake).toBeTruthy();
      expect(p.lastWatched!.rating % 0.5).toBe(0);
      expect(p.doubleFeature).toBeTruthy();
      for (const g of p.genres) expect(genreIds.has(g)).toBe(true);
      for (const text of [p.bio, p.hotTake]) {
        expect(typeof text === "object" && text.en && text.tr).toBeTruthy();
      }
      expect(p.persona!.lines.en.length).toBe(p.persona!.lines.tr.length);
      expect(p.persona!.lines.en.length).toBeGreaterThanOrEqual(3);
      expect(p.topFive!.length).toBe(5);
      expect(p.watchlist!.length).toBeGreaterThanOrEqual(3);
      expect(p.watchlist!.length).toBeLessThanOrEqual(5);
      expect(typeof p.doubleFeature!.note === "object").toBe(true);
    }
    expect(SAMPLE_PROFILE_DRAFT.photo).toMatch(UNSPLASH);
    expect(SEED_PROFILES.map((p) => p.photo)).not.toContain(SAMPLE_PROFILE_DRAFT.photo);
  });

  it("spans Istanbul, Ankara and Izmir so the city filter has something to filter", () => {
    const count = (c: string) => SEED_PROFILES.filter((p) => p.city === c).length;
    expect(count("Istanbul")).toBeGreaterThanOrEqual(6);
    expect(count("Ankara")).toBeGreaterThanOrEqual(3);
    expect(count("Izmir")).toBeGreaterThanOrEqual(3);
  });

  it("only references catalog films in watchlists that aren't already favorites", () => {
    for (const p of SEED_PROFILES) {
      const favs = new Set(p.favorites.map((f) => f.id));
      for (const w of p.watchlist ?? []) expect(favs.has(w.id), `${p.id}:${w.id}`).toBe(false);
    }
  });

  it("covers every mode", () => {
    const modes = new Set(SEED_PROFILES.map((p) => p.mode));
    expect(modes).toEqual(new Set(["date", "buddy", "both"]));
  });
});
