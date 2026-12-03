/**
 * A realistic Letterboxd export for "Toprak Ilgaz", generated on the fly so
 * anyone can run the full import pipeline (zip → CSV → taste → live posters)
 * without a `.zip` of their own. Same files, headers and URI style as the
 * official export; deterministic, so the result is testable.
 */
import { FILMS } from "@/data/films";
import type { Film } from "../types";
import { hash } from "../utils";
import { toCsv } from "./csv";
import { writeZip } from "./zip";

interface DemoFilm {
  title: string;
  year: number;
}

const catalog = (id: string): DemoFilm => {
  const f = FILMS.find((x) => x.id === id);
  if (!f) throw new Error(`demo export: unknown film ${id}`);
  return { title: f.title, year: f.year };
};

/** Films outside the curated catalog, so the live poster lookup has work to do. */
const OFF_CATALOG = {
  werckmeister: { title: "Werckmeister Harmonies", year: 2000 },
  daysOfBeingWild: { title: "Days of Being Wild", year: 1990 },
  evilDoesNotExist: { title: "Evil Does Not Exist", year: 2023 },
  fallenLeaves: { title: "Fallen Leaves", year: 2023 },
  daysOfHeaven: { title: "Days of Heaven", year: 1978 },
} satisfies Record<string, DemoFilm>;

/** The films Toprak loves, with their ratings. */
const LOVED: [DemoFilm, number][] = [
  [catalog("distant"), 5],
  [catalog("in-the-mood-for-love"), 5],
  [OFF_CATALOG.werckmeister, 5],
  [catalog("perfect-days"), 5],
  [catalog("stalker"), 5],
  [catalog("winter-sleep"), 5],
  [catalog("happy-together"), 5],
  [catalog("yi-yi"), 5],
  [catalog("close-up"), 5],
  [catalog("once-upon-a-time-in-anatolia"), 4.5],
  [catalog("the-wild-pear-tree"), 4.5],
  [catalog("chungking-express"), 4.5],
  [catalog("drive-my-car"), 4.5],
  [catalog("paris-texas"), 4.5],
  [catalog("mirror"), 4.5],
  [catalog("taste-of-cherry"), 4.5],
  [catalog("tokyo-story"), 4.5],
  [catalog("the-turin-horse"), 4.5],
  [OFF_CATALOG.daysOfBeingWild, 4.5],
  [catalog("past-lives"), 4],
  [catalog("aftersun"), 4],
  [catalog("burning"), 4],
  [catalog("head-on"), 4],
  [catalog("still-walking"), 4],
  [catalog("certified-copy"), 4],
];

const FAVORITES = [catalog("distant"), catalog("in-the-mood-for-love"), OFF_CATALOG.werckmeister, catalog("perfect-days")];

/** Latest diary entry: the Last Watched the importer should find. */
const LAST: [DemoFilm, number] = [catalog("la-chimera"), 4];

const WATCHLIST: DemoFilm[] = [
  catalog("about-dry-grasses"),
  OFF_CATALOG.evilDoesNotExist,
  catalog("satantango"),
  OFF_CATALOG.fallenLeaves,
  catalog("kosmos"),
  catalog("the-zone-of-interest"),
  OFF_CATALOG.daysOfHeaven,
  catalog("decision-to-leave"),
  catalog("love-exposure"),
  catalog("sunrise"),
];

const B62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Short film URI in Letterboxd's style (`https://boxd.it/2bfK`). */
export function demoUri(f: DemoFilm, salt = ""): string {
  let n = hash(`${salt}${f.title}|${f.year}`);
  let s = "";
  for (let i = 0; i < 4; i++) {
    s += B62[n % 62];
    n = Math.floor(n / 62);
  }
  return `https://boxd.it/${s}`;
}

const day = (base: string, offset: number) => {
  const d = new Date(`${base}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

export const DEMO_DIARY_ENTRIES = 312;

export interface DemoExport {
  files: { name: string; data: string }[];
}

export function buildDemoExport(): DemoExport {
  const key = (f: DemoFilm) => `${f.title}|${f.year}`;
  const loved = new Map(LOVED.map(([f, r]) => [key(f), r]));
  const watchKeys = new Set(WATCHLIST.map(key));

  // Everything else they've seen from the catalog gets a plausible, deterministic rating.
  const rest: [DemoFilm, number][] = FILMS.filter((f: Film) => !loved.has(key(f)) && !watchKeys.has(key(f)) && key(f) !== key(LAST[0]))
    .filter((f) => hash(`seen:${f.id}`) % 10 < 7)
    .map((f) => [{ title: f.title, year: f.year }, 2 + (hash(`rate:${f.id}`) % 5) * 0.5]);
  const rated: [DemoFilm, number][] = [...LOVED, ...rest, LAST];

  const profile = toCsv([
    ["Date Joined", "Username", "Given Name", "Family Name", "Email Address", "Location", "Website", "Bio", "Pronoun", "Favorite Films"],
    [
      "2019-03-14",
      "toprakreels",
      "Toprak",
      "Ilgaz",
      "",
      "Kadıköy, İstanbul, Türkiye",
      "",
      'Night-shift editor. Ferry commuter. <i>"Subtitles on, always."</i>',
      "they/them",
      FAVORITES.map((f) => demoUri(f)).join(", "),
    ],
  ]);

  const ratings = toCsv([["Date", "Name", "Year", "Letterboxd URI", "Rating"], ...rated.map(([f, r], i) => [day("2024-01-05", i * 3), f.title, f.year, demoUri(f), r])]);
  const watched = toCsv([["Date", "Name", "Year", "Letterboxd URI"], ...rated.map(([f], i) => [day("2024-01-05", i * 3), f.title, f.year, demoUri(f)])]);
  const likes = toCsv([
    ["Date", "Name", "Year", "Letterboxd URI"],
    ...rated.filter(([, r]) => r >= 4.5).map(([f], i) => [day("2024-02-01", i * 9), f.title, f.year, demoUri(f)]),
  ]);
  const watchlist = toCsv([["Date", "Name", "Year", "Letterboxd URI"], ...WATCHLIST.map((f, i) => [day("2025-06-01", i * 14), f.title, f.year, demoUri(f)])]);

  // 312 diary entries over two years, rewatches included; the last one is LAST.
  const pool = [...LOVED, ...LOVED, ...rest];
  const diaryRows: (string | number)[][] = [];
  const seen = new Set<string>();
  for (let i = 0; i < DEMO_DIARY_ENTRIES - 1; i++) {
    const [f, r] = pool[hash(`diary:${i}`) % pool.length]!;
    const watchedDate = day("2024-11-01", Math.floor((i * 755) / DEMO_DIARY_ENTRIES));
    diaryRows.push([watchedDate, f.title, f.year, demoUri(f, `entry${i}:`), hash(`unrated:${i}`) % 9 === 0 ? "" : r, seen.has(key(f)) ? "Yes" : "", "", watchedDate]);
    seen.add(key(f));
  }
  diaryRows.push(["2026-11-29", LAST[0].title, LAST[0].year, demoUri(LAST[0], "entry-last:"), LAST[1], "", "kadikoy-sinemasi", "2026-11-28"]);
  const diary = toCsv([["Date", "Name", "Year", "Letterboxd URI", "Rating", "Rewatch", "Tags", "Watched Date"], ...diaryRows]);

  return {
    files: [
      { name: "profile.csv", data: profile },
      { name: "ratings.csv", data: ratings },
      { name: "diary.csv", data: diary },
      { name: "watched.csv", data: watched },
      { name: "watchlist.csv", data: watchlist },
      { name: "likes/films.csv", data: likes },
    ],
  };
}

/** The demo export as a real `.zip`, exactly like the one Letterboxd emails you. */
export async function buildDemoExportZip(): Promise<Uint8Array> {
  return writeZip(buildDemoExport().files);
}

export const DEMO_EXPORT_NAME = "letterboxd-toprakreels-2026-12-03-02-00-utc.zip";
