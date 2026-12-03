import { describe, expect, it } from "vitest";
import { FILMS, film } from "@/data/films";
import { SEED_PROFILES } from "@/data/profiles";
import { DEFAULT_ARCHIVE_QUERY, catalogCountries, filmsBy, filterArchive, followersOf, loveCounts, relationsTo, TURKISH, whoLoves } from "@/lib/archive";
import { filmKey } from "@/lib/utils";

const byId = (id: string) => SEED_PROFILES.find((p) => p.id === id)!;

describe("who loves this film", () => {
  it("finds everyone holding a film, strongest relation first", () => {
    const lovers = whoLoves(film("in-the-mood-for-love"), SEED_PROFILES);
    expect(lovers.map((l) => l.profile.id)).toContain("defne");
    expect(lovers[0]!.relations[0]).toBe("favorite");
    for (let i = 1; i < lovers.length; i++) {
      const order = ["favorite", "topFive", "doubleFeature", "lastWatched", "watchlist"];
      expect(order.indexOf(lovers[i]!.relations[0]!)).toBeGreaterThanOrEqual(order.indexOf(lovers[i - 1]!.relations[0]!));
    }
  });

  it("reads every relation: Four, top five, Double Feature, a good last watch, watchlist", () => {
    expect(relationsTo(film("in-the-mood-for-love"), byId("defne"))).toEqual(["favorite"]);
    expect(relationsTo(film("chungking-express"), byId("defne"))).toEqual(["topFive"]);
    expect(relationsTo(film("fallen-angels"), byId("defne"))).toEqual(["doubleFeature"]);
    expect(relationsTo(film("past-lives"), byId("defne"))).toEqual(["lastWatched"]);
    expect(relationsTo(film("perfect-days"), byId("defne"))).toEqual(["watchlist"]);
    expect(relationsTo(film("the-thing"), byId("defne"))).toEqual([]);
  });

  it("counts cinephiles per film once, however many ways they hold it", () => {
    const counts = loveCounts(SEED_PROFILES);
    const k = filmKey(film("about-dry-grasses"));
    const expected = SEED_PROFILES.filter((p) => relationsTo(film("about-dry-grasses"), p).length > 0).length;
    expect(counts.get(k)).toBe(expected);
    expect(expected).toBeGreaterThanOrEqual(4); // the most-wanted Turkish film among the seeds
  });
});

describe("auteurs", () => {
  it("lists a director's catalog films oldest first, including co-directed credits", () => {
    const ceylan = filmsBy("Nuri Bilge Ceylan", FILMS);
    expect(ceylan.length).toBeGreaterThanOrEqual(6);
    expect(ceylan.map((f) => f.year)).toEqual([...ceylan.map((f) => f.year)].sort((a, b) => a - b));
    expect(filmsBy("Yılmaz Güney & Şerif Gören", FILMS).map((f) => f.id)).toEqual(["yol"]);
    expect(filmsBy("Josh & Benny Safdie", FILMS).map((f) => f.id)).toEqual(["uncut-gems"]);
  });

  it("finds followers by their three directors and by films in their Four", () => {
    const followers = followersOf("Wong Kar-wai", SEED_PROFILES);
    const ids = followers.map((f) => f.profile.id);
    expect(ids).toEqual(expect.arrayContaining(["defne", "linh", "selim"]));
    expect(followers[0]!.reasons).toContain("follows");
    expect(followers.find((f) => f.profile.id === "defne")!.films.map((f) => f.id)).toContain("in-the-mood-for-love");
  });
});

describe("archive filters", () => {
  it("filters Turkish cinema, genres, eras and auteurs together", () => {
    const turkish = filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, country: TURKISH });
    expect(turkish.length).toBeGreaterThanOrEqual(18);
    expect(turkish.every((f) => f.country === "Türkiye")).toBe(true);
    const classicTurkishRomance = filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, country: TURKISH, genre: "romance", era: "newwaves" });
    expect(classicTurkishRomance.map((f) => f.id).sort()).toEqual(["my-licensed-love", "time-to-love", "the-girl-with-the-red-scarf"].sort());
    const ozu = filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, auteur: "Yasujirō Ozu" });
    expect(ozu.map((f) => f.id).sort()).toEqual(["late-spring", "tokyo-story"]);
  });

  it("searches original titles, directors and countries, accent-insensitive", () => {
    expect(filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, query: "kis uykusu" }).map((f) => f.id)).toEqual(["winter-sleep"]);
    expect(filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, query: "ahlat" }).map((f) => f.id)).toEqual(["the-wild-pear-tree"]);
    expect(filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, query: "zulawski" }).map((f) => f.id)).toEqual(["possession"]);
  });

  it("sorts by year, rating, title and by how loved a film is", () => {
    const newest = filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, sort: "year-desc" });
    expect(newest[0]!.year).toBe(Math.max(...FILMS.map((f) => f.year)));
    const oldest = filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, sort: "year-asc" });
    expect(oldest[0]!.id).toBe("nosferatu");
    const rated = filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, sort: "rating" });
    expect(rated[0]!.imdbRating).toBe(Math.max(...FILMS.map((f) => f.imdbRating ?? 0)));
    const loved = loveCounts(SEED_PROFILES);
    const top = filterArchive(FILMS, { ...DEFAULT_ARCHIVE_QUERY, sort: "loved" }, loved)[0]!;
    expect(loved.get(filmKey(top))).toBe(Math.max(...loved.values()));
  });

  it("lists countries by how many films they have", () => {
    const countries = catalogCountries(FILMS);
    expect(countries[0]!.country).toBe("USA");
    expect(countries.find((c) => c.country === "Türkiye")!.count).toBeGreaterThanOrEqual(18);
  });
});
