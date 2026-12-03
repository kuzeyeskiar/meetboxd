import { describe, expect, it } from "vitest";
import { film } from "@/data/films";
import { catalogMatch, mergeDirectors, mergeFilms, searchCatalog, searchCatalogDirectors } from "@/lib/cinema/catalog";
import { imdbNamesUrl, imdbQuerySlug, imdbTitlesUrl, parseKnownFor, parseNames, parseTitles } from "@/lib/cinema/imdb";
import { rankTmdbPeople, tmdbMovieToFilm, tmdbPersonToDirector } from "@/lib/cinema/tmdb";
import { sizedImage } from "@/lib/images";

// Recorded (trimmed) payloads from https://v3.sg.media-imdb.com/suggestion/…
const IMDB_TITLES = {
  d: [
    { i: { height: 3556, imageUrl: "https://m.media-amazon.com/images/M/MV5BYjk1Y2U4MjQ@._V1_.jpg", width: 2400 }, id: "tt6751668", l: "Parasite", q: "feature", qid: "movie", rank: 380, s: "Song Kang-ho, Lee Sun-kyun", y: 2019 },
    { id: "tt3560094", l: "Stalker", q: "TV series", qid: "tvSeries", s: "Dylan McDermott", y: 2014 },
    { i: { height: 900, imageUrl: "https://m.media-amazon.com/images/M/MV5BMGZm@._V1_.jpg", width: 600 }, id: "tt30852970", l: "Lover Stalker Killer", qid: "movie", s: "Dave Kroupa", y: 2024 },
    { id: "nm0000001", l: "Not a title" },
  ],
};
const IMDB_NAMES = {
  d: [
    { i: { imageUrl: "https://m.media-amazon.com/images/M/MV5BMTY4MTQ@@._V1_.jpg" }, id: "nm6888432", l: "Kari Wong", s: "Actress, Unicorn Academy (2023-2026)" },
    { i: { imageUrl: "https://m.media-amazon.com/images/M/MV5BMTY4MTQyMjI4NV5BMl5BanBnXkFtZTcwNDk2MzQ2MQ@@._V1_.jpg" }, id: "nm0939182", l: "Wong Kar-Wai", s: "Director, The Grandmaster (2013)" },
  ],
};

describe("IMDb suggestion index", () => {
  it("builds accent-free, lowercase query slugs", () => {
    expect(imdbQuerySlug("  Amélie ")).toBe("amelie");
    expect(imdbQuerySlug("Kış Uykusu")).toBe("kis%20uykusu");
    expect(imdbTitlesUrl("Stalker")).toBe("https://v3.sg.media-imdb.com/suggestion/titles/x/stalker.json");
    expect(imdbNamesUrl("Wong Kar")).toBe("https://v3.sg.media-imdb.com/suggestion/names/x/wong%20kar.json");
  });

  it("keeps films only, with tt ids, years, cast and the real poster", () => {
    const films = parseTitles(IMDB_TITLES);
    expect(films.map((f) => f.imdbId)).toEqual(["tt6751668", "tt30852970"]);
    expect(films[0]).toMatchObject({ id: "imdb-tt6751668", title: "Parasite", year: 2019, cast: "Song Kang-ho, Lee Sun-kyun", director: "" });
    expect(films[0]!.posterUrl).toContain("m.media-amazon.com");
  });

  it("parses people, filmmakers first", () => {
    const people = parseNames(IMDB_NAMES);
    expect(people[0]).toMatchObject({ name: "Wong Kar-Wai", imdbId: "nm0939182", role: "Director", knownFor: ["The Grandmaster (2013)"] });
    expect(people[1]!.role).toBe("Actress");
    expect(parseKnownFor(undefined)).toEqual({ knownFor: [] });
  });

  it("survives malformed payloads", () => {
    expect(parseTitles(null)).toEqual([]);
    expect(parseNames({ d: "nope" as unknown as [] })).toEqual([]);
  });
});

describe("TMDB mapping", () => {
  it("maps details with director, IMDb id, genres and a rating", () => {
    const f = tmdbMovieToFilm({
      id: 843,
      title: "In the Mood for Love",
      release_date: "2000-09-29",
      poster_path: "/iYypPT4bhqXfq1b6EnmxvRt6b2Y.jpg",
      genres: [{ id: 18 }, { id: 10749 }],
      runtime: 98,
      vote_average: 8.06,
      vote_count: 3000,
      external_ids: { imdb_id: "tt0118694" },
      credits: { crew: [{ job: "Director", name: "Wong Kar-wai" }, { job: "Writer", name: "Wong Kar-wai" }], cast: [{ name: "Tony Leung" }, { name: "Maggie Cheung" }] },
    })!;
    expect(f).toMatchObject({ id: "tmdb-843", director: "Wong Kar-wai", genres: ["drama", "romance"], imdbId: "tt0118694", tmdbRating: 8.1, runtime: 98, cast: "Tony Leung, Maggie Cheung" });
    expect(f.posterUrl).toBe("https://image.tmdb.org/t/p/w500/iYypPT4bhqXfq1b6EnmxvRt6b2Y.jpg");
    expect(tmdbMovieToFilm({ id: 1, title: "Undated" })).toBeNull();
  });

  it("maps people with portraits and known films, directors first", () => {
    const ranked = rankTmdbPeople([
      { id: 1, name: "An Actor", known_for_department: "Acting" },
      { id: 2, name: "Céline Sciamma", known_for_department: "Directing", profile_path: "/x.jpg", known_for: [{ title: "Portrait of a Lady on Fire", release_date: "2019-05-19" }] },
    ]);
    expect(ranked[0]!.name).toBe("Céline Sciamma");
    expect(tmdbPersonToDirector(ranked[0]!)).toMatchObject({ role: "Director", photo: "https://image.tmdb.org/t/p/h632/x.jpg", knownFor: ["Portrait of a Lady on Fire (2019)"] });
  });
});

describe("catalog merge", () => {
  it("upgrades live results to the curated copy (director, genres, rating) by IMDb id", () => {
    const live = parseTitles(IMDB_TITLES);
    const merged = mergeFilms(live, "parasite");
    expect(merged[0]).toMatchObject({ id: "parasite", director: "Bong Joon-ho", imdbRating: 8.5 });
    expect(merged.some((f) => f.imdbId === "tt30852970")).toBe(true);
  });

  it("matches by title + year when there is no id", () => {
    expect(catalogMatch({ title: "Stalker", year: 1979 })?.id).toBe("stalker");
    expect(catalogMatch({ title: "Stalker", year: 2014 })).toBeUndefined();
  });

  it("puts curated directors first and dedupes upstream people", () => {
    const merged = mergeDirectors(parseNames(IMDB_NAMES), "wong");
    expect(merged[0]).toMatchObject({ name: "Wong Kar-wai", curated: true });
    expect(merged.filter((d) => d.imdbId === "nm0939182")).toHaveLength(1);
  });

  it("searches the catalog offline by title, director or year", () => {
    expect(searchCatalog("tarkovsky").map((f) => f.id)).toEqual(expect.arrayContaining(["stalker", "solaris", "mirror"]));
    expect(searchCatalog("1979").map((f) => f.id)).toContain("alien");
    expect(searchCatalogDirectors("bong")[0]!.name).toBe("Bong Joon-ho");
  });
});

describe("CDN-native image sizing", () => {
  it("resizes IMDb/Amazon posters by width", () => {
    const url = film("stalker").posterUrl!;
    expect(sizedImage(url, 342)).toMatch(/\._V1_QL75_UX342_\.jpg$/);
    expect(sizedImage(sizedImage(url, 342), 100)).toMatch(/\._V1_QL75_UX100_\.jpg$/);
  });

  it("picks the nearest TMDB size and keeps profile photos in their own sizes", () => {
    expect(sizedImage("https://image.tmdb.org/t/p/w500/a.jpg", 300)).toBe("https://image.tmdb.org/t/p/w342/a.jpg");
    expect(sizedImage("https://image.tmdb.org/t/p/w500/a.jpg", 2000)).toBe("https://image.tmdb.org/t/p/w780/a.jpg");
    expect(sizedImage("https://image.tmdb.org/t/p/h632/p.jpg", 96)).toBe("https://image.tmdb.org/t/p/w185/p.jpg");
  });

  it("crops Unsplash portraits around faces", () => {
    const u = new URL(sizedImage("https://images.unsplash.com/photo-1524504388940-b1c1722653e1", 400, { ratio: 1.25 }));
    expect(u.searchParams.get("w")).toBe("400");
    expect(u.searchParams.get("h")).toBe("500");
    expect(u.searchParams.get("crop")).toContain("faces");
  });

  it("passes data URLs and unknown hosts through", () => {
    expect(sizedImage("data:image/jpeg;base64,xyz", 100)).toBe("data:image/jpeg;base64,xyz");
    expect(sizedImage("https://example.com/a.jpg", 100)).toBe("https://example.com/a.jpg");
  });
});
