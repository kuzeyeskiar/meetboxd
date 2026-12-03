import { describe, expect, it } from "vitest";
import { SEED_PROFILES } from "@/data/profiles";
import { applyImportToProfile } from "@/lib/letterboxd/apply";
import { parseCsv, parseCsvRecords, toCsv } from "@/lib/letterboxd/csv";
import { buildDemoExport, buildDemoExportZip, DEMO_DIARY_ENTRIES, demoUri } from "@/lib/letterboxd/demo";
import {
  LetterboxdImportError,
  classifyFile,
  extractTaste,
  isUnresolved,
  matchCatalog,
  pickLiveMatch,
  readLetterboxdFiles,
  resolveImportFilms,
} from "@/lib/letterboxd/importer";
import { crc32, readZip, writeZip, ZipError } from "@/lib/letterboxd/zip";
import type { Film } from "@/lib/types";

const enc = new TextEncoder();

describe("RFC 4180 CSV", () => {
  it("handles quoted commas, doubled quotes, embedded newlines and CRLF", () => {
    const csv = 'Name,Year,Note\r\n"Paris, Texas",1984,"He said ""Travis""."\r\n"Multi\nline",2000,ok\r\n';
    expect(parseCsv(csv)).toEqual([
      ["Name", "Year", "Note"],
      ["Paris, Texas", "1984", 'He said "Travis".'],
      ["Multi\nline", "2000", "ok"],
    ]);
  });

  it("strips a UTF-8 BOM and keeps Turkish characters intact", () => {
    const rows = parseCsvRecords("﻿Date,Name,Year\n2026-11-02,Kış Uykusu,2014\n2026-11-03,Ahlat Ağacı,2018\n");
    expect(Object.keys(rows[0]!)).toEqual(["Date", "Name", "Year"]);
    expect(rows.map((r) => r.Name)).toEqual(["Kış Uykusu", "Ahlat Ağacı"]);
  });

  it("reads missing trailing columns as empty strings and skips blank lines", () => {
    const rows = parseCsvRecords("Date,Name,Year,Letterboxd URI,Rating\n2026-01-01,Stalker,1979\n\n2026-01-02,Mirror,1975,https://boxd.it/x,4.5\n");
    expect(rows).toHaveLength(2);
    expect(rows[0]!.Rating).toBe("");
    expect(rows[1]!.Rating).toBe("4.5");
  });

  it("round-trips through toCsv", () => {
    const rows = [["a", 'b "c"', "d,e"], ["1", "line\nbreak", " lead"]];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe("zip", () => {
  it("round-trips stored and deflated entries with UTF-8 names", async () => {
    const files = [
      { name: "profile.csv", data: "Username\nkuzey\n" },
      { name: "likes/films.csv", data: "Name,Year\n" + "Kış Uykusu,2014\n".repeat(50) },
    ];
    for (const compress of [false, true]) {
      const zip = await writeZip(files, { compress });
      const out = await readZip(zip);
      expect(out.map((e) => e.name)).toEqual(["profile.csv", "likes/films.csv"]);
      expect(new TextDecoder().decode(out[1]!.data)).toBe(files[1]!.data);
    }
  });

  it("computes the standard CRC-32", () => {
    expect(crc32(enc.encode("123456789")).toString(16)).toBe("cbf43926");
  });

  it("rejects something that isn't a zip", async () => {
    await expect(readZip(enc.encode("definitely not a zip file at all, no sir"))).rejects.toBeInstanceOf(ZipError);
  });
});

describe("reading an export", () => {
  it("classifies export files and ignores lists and deleted items", () => {
    expect(classifyFile("profile.csv")).toBe("profile");
    expect(classifyFile("letterboxd-kuzey-2026/diary.csv")).toBe("diary");
    expect(classifyFile("likes/films.csv")).toBe("likes");
    expect(classifyFile("films.csv")).toBe("likes");
    expect(classifyFile("lists/best-of-2025.csv")).toBeNull();
    expect(classifyFile("deleted/diary.csv")).toBeNull();
    expect(classifyFile("notes.txt")).toBeNull();
  });

  it("unpacks the demo .zip and parses every file", async () => {
    const data = await readLetterboxdFiles([{ name: "export.zip", data: await buildDemoExportZip() }]);
    expect(data.files).toEqual(["profile.csv", "ratings.csv", "diary.csv", "watched.csv", "watchlist.csv", "likes/films.csv"]);
    expect(data.diary).toHaveLength(DEMO_DIARY_ENTRIES);
    expect(data.profile?.Username).toBe("toprakreels");
  });

  it("accepts loose CSVs too", async () => {
    const data = await readLetterboxdFiles(buildDemoExport().files.filter((f) => f.name !== "profile.csv"));
    expect(data.profile).toBeNull();
    expect(data.watchlist.length).toBeGreaterThan(0);
  });

  it("explains what went wrong", async () => {
    await expect(readLetterboxdFiles([])).rejects.toMatchObject({ code: "empty" });
    await expect(readLetterboxdFiles([{ name: "notes.txt", data: "hello" }])).rejects.toMatchObject({ code: "unrecognised" });
    await expect(readLetterboxdFiles([{ name: "broken.zip", data: enc.encode("PK\u0003\u0004 nope") }])).rejects.toBeInstanceOf(LetterboxdImportError);
  });
});

describe("taste extraction", () => {
  it("maps the demo export into Four Favorites, Top Five, Last Watched, Watchlist and auteurs", async () => {
    const imp = extractTaste(await readLetterboxdFiles(buildDemoExport().files));
    expect(imp.favorites.map((f) => f.title)).toEqual(["Distant", "In the Mood for Love", "Werckmeister Harmonies", "Perfect Days"]);
    // Werckmeister Harmonies is not in the catalog: kept as a placeholder for live resolution.
    expect(isUnresolved(imp.favorites[2]!)).toBe(true);
    expect(imp.topFive).toHaveLength(5);
    expect(imp.topFive.map((f) => f.id).sort()).toEqual(["close-up", "happy-together", "stalker", "winter-sleep", "yi-yi"]);
    expect(imp.lastWatched).toEqual({ film: expect.objectContaining({ id: "la-chimera" }), rating: 4 });
    expect(imp.watchlist).toHaveLength(8);
    expect(imp.watchlist[0]!.id).toBe("sunrise"); // most recently added first
    expect(imp.directors[0]).toBe("Nuri Bilge Ceylan");
    expect(imp.directors).toHaveLength(3);
    expect(imp.genres).toContain("drama");
    expect(imp.stats).toMatchObject({ diary: DEMO_DIARY_ENTRIES, favorites: 4, directors: 3 });
    expect(imp.stats.matched).toBeGreaterThan(100);
  });

  it("reads identity from profile.csv: Turkish location, HTML-free bio, Letterboxd username", async () => {
    const imp = extractTaste(await readLetterboxdFiles(buildDemoExport().files));
    expect(imp.identity).toEqual({
      displayName: "Toprak Ilgaz",
      username: "toprakreels",
      letterboxd: "toprakreels",
      city: "Istanbul",
      bio: 'Night-shift editor. Ferry commuter. "Subtitles on, always."',
    });
  });

  it("picks the top-rated films when profile.csv has fewer than four favorites", () => {
    const ratings = toCsv([
      ["Date", "Name", "Year", "Letterboxd URI", "Rating"],
      ["2026-01-01", "Stalker", 1979, "https://boxd.it/a", 5],
      ["2026-01-02", "Kış Uykusu", 2014, "https://boxd.it/b", 4.5],
      ["2026-01-03", "Mirror", 1975, "https://boxd.it/c", 2],
      ["2026-01-04", "Yi Yi", 2000, "https://boxd.it/d", 4],
    ]);
    const profile = toCsv([
      ["Username", "Favorite Films"],
      ["kuzey", "https://boxd.it/d"],
    ]);
    return readLetterboxdFiles([
      { name: "profile.csv", data: profile },
      { name: "ratings.csv", data: ratings },
    ]).then((data) => {
      const imp = extractTaste(data);
      // profile favorite first, then the best-rated; a 2-star film never becomes a favorite.
      expect(imp.favorites.map((f) => f.id)).toEqual(["yi-yi", "stalker", "winter-sleep"]);
      expect(imp.warnings).toContain("favorites-inferred");
      expect(imp.warnings).toContain("no-diary");
    });
  });

  it("matches Turkish original titles and tolerates a year of drift", () => {
    expect(matchCatalog("Kış Uykusu", 2014)?.id).toBe("winter-sleep");
    expect(matchCatalog("Kosmos", 2010)?.id).toBe("kosmos");
    expect(matchCatalog("Not A Real Film", 2001)).toBeUndefined();
  });

  it("keeps the exact half-star rating of the latest diary entry", () => {
    const diary = toCsv([
      ["Date", "Name", "Year", "Letterboxd URI", "Rating", "Rewatch", "Tags", "Watched Date"],
      ["2026-03-01", "Stalker", 1979, "https://boxd.it/e1", 3.5, "", "", "2026-02-28"],
      ["2026-03-05", "Mirror", 1975, "https://boxd.it/e2", "", "", "", "2026-03-05"],
      ["2026-03-04", "Solaris", 1972, "https://boxd.it/e3", 0.5, "", "", "2026-03-04"],
    ]);
    return readLetterboxdFiles([{ name: "diary.csv", data: diary }]).then((data) => {
      // The newest entry is unrated, so Last Watched is the newest *rated* one.
      expect(extractTaste(data).lastWatched).toEqual({ film: expect.objectContaining({ id: "solaris" }), rating: 0.5 });
    });
  });
});

describe("live resolution", () => {
  const werckmeister: Film = { id: "imdb-tt0249241", title: "Werckmeister Harmonies", year: 2000, director: "", genres: [], imdbId: "tt0249241", posterUrl: "https://m.media-amazon.com/images/M/x._V1_.jpg" };

  it("only accepts a live hit with the same title and a close year", () => {
    expect(pickLiveMatch("Werckmeister Harmonies", 2000, [{ ...werckmeister, year: 1990 }, werckmeister])).toBe(werckmeister);
    expect(pickLiveMatch("Werckmeister Harmonies", 2000, [{ ...werckmeister, title: "Werckmeister" }])).toBeUndefined();
  });

  it("swaps catalog misses for live results and reports progress", async () => {
    const imp = extractTaste(await readLetterboxdFiles(buildDemoExport().files));
    const seen: string[] = [];
    const progress: [number, number][] = [];
    const out = await resolveImportFilms(
      imp,
      async (title) => {
        seen.push(title);
        return title === "Werckmeister Harmonies" ? [werckmeister] : [];
      },
      (d, n) => progress.push([d, n]),
    );
    expect(out.favorites[2]).toBe(werckmeister);
    expect(seen).toContain("Fallen Leaves"); // watchlist misses are looked up too
    expect(seen).not.toContain("Distant"); // catalog films never are
    expect(progress.at(-1)).toEqual([seen.length, seen.length]);
  });
});

describe("applying an import", () => {
  it("replaces taste, keeps identity and the Four full", async () => {
    const me = SEED_PROFILES[0]!;
    const imp = extractTaste(await readLetterboxdFiles(buildDemoExport().files));
    const next = applyImportToProfile(me, { ...imp, favorites: imp.favorites.slice(0, 2) });
    expect(next.displayName).toBe(me.displayName);
    expect(next.photo).toBe(me.photo);
    expect(next.favorites).toHaveLength(4);
    expect(next.favorites[0]!.id).toBe("distant");
    expect(next.watchlist).toEqual(imp.watchlist);
    expect(next.letterboxd).toBe("toprakreels");
    expect(next.directors[0]).toBe("Nuri Bilge Ceylan");
  });

  it("builds deterministic Letterboxd-style URIs", () => {
    expect(demoUri({ title: "Stalker", year: 1979 })).toMatch(/^https:\/\/boxd\.it\/[0-9A-Za-z]{4}$/);
    expect(demoUri({ title: "Stalker", year: 1979 })).toBe(demoUri({ title: "Stalker", year: 1979 }));
  });
});
