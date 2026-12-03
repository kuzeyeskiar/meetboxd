/**
 * Locale-aware casing for a bilingual, uppercase-heavy interface.
 *
 * The display and mono tiers are `text-transform: uppercase`, and CSS uppercases
 * by the element's `lang`: under `lang="tr"` an `i` becomes `İ`, under `lang="en"`
 * it becomes `I`. The page's `lang` follows the UI locale, so the rule is simply
 * to mark text whose *own* language differs from the UI:
 *
 * - Turkish names stay Turkish in the English UI (`ZEYNEP DEMİR`, never `DEMIR`).
 * - English film titles stay English in the Turkish UI (`DISTANT`, never `DİSTANT`).
 * - Cities are translated (`Istanbul` → `İstanbul`), so they uppercase to `İSTANBUL`.
 *
 * `upper()` does the same in JS (canvas share cards, ICS, aria labels).
 */
import type { Film, Locale } from "./types";

const BCP47: Record<Locale, string> = { en: "en-US", tr: "tr-TR" };

/** `toLocaleUpperCase` with the right Turkish/English rules. */
export function upper(text: string, lang: Locale): string {
  return text.toLocaleUpperCase(BCP47[lang]);
}

export function lower(text: string, lang: Locale): string {
  return text.toLocaleLowerCase(BCP47[lang]);
}

// ---------------------------------------------------------------------------
// Cities

const CITY_TR: Record<string, string> = {
  istanbul: "İstanbul",
  izmir: "İzmir",
  ankara: "Ankara",
  eskisehir: "Eskişehir",
  antalya: "Antalya",
  bursa: "Bursa",
  berlin: "Berlin",
  seoul: "Seul",
  paris: "Paris",
  london: "Londra",
  "mexico city": "Meksiko",
  stockholm: "Stokholm",
  lisbon: "Lizbon",
  "new york": "New York",
  rotterdam: "Rotterdam",
  tokyo: "Tokyo",
  rome: "Roma",
  athens: "Atina",
};

const CITY_EN: Record<string, string> = {
  istanbul: "Istanbul",
  izmir: "Izmir",
  eskisehir: "Eskisehir",
};

const cityKey = (city: string) =>
  city
    .trim()
    .replace(/İ/g, "I")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .toLowerCase();

/** The city's name in the UI language: `Istanbul` ⇄ `İstanbul`. Unknown cities pass through. */
export function cityLabel(city: string, locale: Locale): string {
  const k = cityKey(city);
  return (locale === "tr" ? CITY_TR[k] : CITY_EN[k]) ?? city;
}

/** Same city regardless of spelling/locale (`İzmir` = `Izmir` = `izmir`). */
export function sameCity(a: string, b: string): boolean {
  return cityKey(a) === cityKey(b);
}

export { cityKey };

/**
 * Pick the city out of a free-form location (`Kadıköy, İstanbul, Türkiye` →
 * `Istanbul`): the first part we know as a city, in its English spelling,
 * else the first part as written.
 */
export function canonicalCity(location: string): string {
  const parts = location
    .split(/[,/|·]/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const part of parts) {
    const k = cityKey(part);
    if (k in CITY_TR) return CITY_EN[k] ?? titleCase(k);
  }
  return parts[0] ?? "";
}

const titleCase = (s: string) => s.replace(/\b\p{L}/gu, (c) => c.toUpperCase());

// ---------------------------------------------------------------------------
// People

const TURKISH_LETTERS = /[ğĞıİşŞçÇöÖüÜ]/;

/** Common Turkish given names that carry no Turkish-only letter (they still uppercase with İ). */
const TURKISH_GIVEN = new Set(
  "ali arda ayla aylin bahar baran berk berna bilge burak can cem cemre defne deniz derin dila ece ekin elif emin emir emre eren erkin esra fatih feride filiz haluk hande hazal irem kaan kemal kerem levent mehmet melis mert metin murat nazli nehir nil nilay nuri onur ozan reha selim selin semih serra sinan tolga toprak tuba umut yavuz yasemin yesim zehra zeki zeynep"
    .split(" "),
);

/**
 * The language a person's name should be cased in. Turkish names keep their
 * dotted capitals in every UI language; everyone else follows English rules.
 */
export function personLang(name: string): Locale {
  if (!name) return "en";
  if (TURKISH_LETTERS.test(name)) return "tr";
  const first = name.trim().split(/\s+/)[0]!.toLowerCase();
  return TURKISH_GIVEN.has(first) ? "tr" : "en";
}

/** Free text (venues, places): Turkish when it carries Turkish letters, unless it's a foreign institute's name. */
export function textLang(text: string): Locale {
  return TURKISH_LETTERS.test(text) && !/\b(Institut|Goethe|Instituto|Istituto)\b/.test(text) ? "tr" : "en";
}

// ---------------------------------------------------------------------------
// Films

const TURKISH_COUNTRIES = new Set(["Türkiye", "Turkey"]);

export function isTurkishFilm(f: Pick<Film, "country" | "originalTitle">): boolean {
  return Boolean(f.originalTitle) && TURKISH_COUNTRIES.has(f.country ?? "");
}

/**
 * The title to show: Turkish films appear under their original title in the
 * Turkish UI (`Kış Uykusu`), everything else under its international title.
 */
export function filmTitle(f: Pick<Film, "title" | "originalTitle" | "country">, locale: Locale): string {
  return locale === "tr" && isTurkishFilm(f) ? f.originalTitle! : f.title;
}

/** The secondary title line, if any (`Kış Uykusu` under `Winter Sleep` in EN). */
export function altTitle(f: Pick<Film, "title" | "originalTitle" | "country">, locale: Locale): string | null {
  if (!f.originalTitle || f.originalTitle === f.title) return null;
  return filmTitle(f, locale) === f.title ? f.originalTitle : f.title;
}

/** `lang` for an element showing `filmTitle(f, locale)`. */
export function filmTitleLang(f: Pick<Film, "title" | "originalTitle" | "country">, locale: Locale): Locale {
  return locale === "tr" && isTurkishFilm(f) ? "tr" : "en";
}

// ---------------------------------------------------------------------------
// Countries (catalog production countries are stored in English)

const COUNTRY_TR: Record<string, string> = {
  "Hong Kong": "Hong Kong",
  "West Germany": "Batı Almanya",
  USSR: "SSCB",
  Sweden: "İsveç",
  France: "Fransa",
  Belgium: "Belçika",
  USA: "ABD",
  UK: "Birleşik Krallık",
  Germany: "Almanya",
  Italy: "İtalya",
  Japan: "Japonya",
  "South Korea": "Güney Kore",
  Taiwan: "Tayvan",
  Iran: "İran",
  Türkiye: "Türkiye",
  Norway: "Norveç",
  Hungary: "Macaristan",
  Russia: "Rusya",
  Poland: "Polonya",
  Spain: "İspanya",
  Mexico: "Meksika",
};

export function countryLabel(country: string, locale: Locale): string {
  return locale === "tr" ? (COUNTRY_TR[country] ?? country) : country;
}
