/**
 * Screening invites: a Double Feature (or a single film) with a format, a
 * place and a time, sent as a ticket in chat. Pure helpers shared by the
 * composer, the ticket, the demo replies and the `.ics` export.
 */
import { cityKey } from "./locale-text";
import type { Film, Locale, ScreeningFormat, ScreeningInvite } from "./types";
import { filmKey, uniqueBy } from "./utils";

/** Real repertory screens by city, for the venue chips. Free text is always allowed. */
export const VENUES: Record<string, string[]> = {
  istanbul: ["Kadıköy Sineması", "Atlas 1948 · Beyoğlu", "Beyoğlu Sineması", "Pera Müzesi Oditoryumu"],
  ankara: ["Büyülü Fener Kızılay", "Ankara Sinema Derneği", "Goethe-Institut Ankara"],
  izmir: ["İzmir Sanat · Kültürpark", "Institut français İzmir", "Havagazı Fabrikası · Alsancak"],
};

export function venuesFor(city: string): string[] {
  return VENUES[cityKey(city)] ?? VENUES.istanbul!;
}

/** Minutes of break between the two films of a double bill. */
export const INTERMISSION = 20;
/** When a runtime is unknown. */
const FALLBACK_RUNTIME = 110;

export function totalRuntime(films: Film[]): number {
  const sum = films.reduce((n, f) => n + (f.runtime || FALLBACK_RUNTIME), 0);
  return films.length > 1 ? sum + INTERMISSION * (films.length - 1) : sum;
}

const two = (n: number) => String(n).padStart(2, "0");

/** `YYYY-MM-DDTHH:mm` in the viewer's local time (a floating time, like a cinema listing). */
export function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
}

export function parseLocalIso(s: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s);
  if (!m) return new Date(NaN);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}

/** The next Friday at 21:00 (next week's, if this Friday's show has started). */
export function nextFridayNight(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 0);
  const add = (5 - d.getDay() + 7) % 7;
  d.setDate(d.getDate() + add);
  if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 7);
  return toLocalIso(d);
}

/** `FRI 05 DEC · 21:00` / `CUM 05 ARA · 21:00` (cased by CSS). */
export function formatWhen(when: string, locale: Locale): { day: string; time: string } {
  const d = parseLocalIso(when);
  if (Number.isNaN(d.getTime())) return { day: when, time: "" };
  const tag = locale === "tr" ? "tr-TR" : "en-GB";
  const weekday = d.toLocaleDateString(tag, { weekday: "short" }).replace(".", "");
  const day = d.toLocaleDateString(tag, { day: "2-digit", month: "short" }).replace(".", "");
  return { day: `${weekday} ${day}`, time: d.toLocaleTimeString(tag, { hour: "2-digit", minute: "2-digit", hour12: false }) };
}

/** Films worth proposing first: both watchlists, then each side's pick, then favorites. */
export function inviteSuggestions(me: { doubleFeature?: { film: Film }; watchlist?: Film[]; favorites: Film[] }, them: { doubleFeature?: { film: Film }; watchlist?: Film[]; favorites: Film[] }): Film[] {
  const theirWatch = new Set((them.watchlist ?? []).map(filmKey));
  const both = (me.watchlist ?? []).filter((f) => theirWatch.has(filmKey(f)));
  return uniqueBy(
    [...both, me.doubleFeature?.film, them.doubleFeature?.film, ...(me.watchlist ?? []), ...(them.watchlist ?? []), ...me.favorites, ...them.favorites].filter((f): f is Film => Boolean(f)),
    filmKey,
  );
}

/** A sensible first draft: a film you both want to see (or your pick) paired with theirs. */
export function draftInvite(me: Parameters<typeof inviteSuggestions>[0], them: Parameters<typeof inviteSuggestions>[1] & { city: string }, now = new Date()): ScreeningInvite {
  const theirWatch = new Set((them.watchlist ?? []).map(filmKey));
  const both = (me.watchlist ?? []).find((f) => theirWatch.has(filmKey(f)));
  const first = both ?? me.doubleFeature?.film ?? me.watchlist?.[0] ?? me.favorites[0]!;
  const second = [them.doubleFeature?.film, ...(them.watchlist ?? []), ...them.favorites].find((f) => f && filmKey(f) !== filmKey(first));
  return {
    films: second ? [first, second] : [first],
    format: "cinema",
    venue: venuesFor(them.city)[0],
    when: nextFridayNight(now),
    status: "pending",
  };
}

export const FORMATS: ScreeningFormat[] = ["cinema", "mubi", "home"];

/** Ticket serial: stable per message, printed like a stub number. */
export function ticketNumber(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return String(h % 10000).padStart(4, "0");
}
