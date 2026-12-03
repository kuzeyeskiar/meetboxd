/**
 * iCalendar (RFC 5545) export for a screening invite: one VEVENT with the
 * double bill's total runtime (+ intermission), the venue, both films and the
 * note. Times are wall-clock times in Europe/Istanbul (UTC+3, no DST since
 * 2016), which is where every seed screening happens; the VTIMEZONE block
 * makes calendars convert correctly anywhere.
 */
import { parseLocalIso, totalRuntime } from "./invite";
import type { ScreeningInvite } from "./types";

export const ICS_TZID = "Europe/Istanbul";

export interface IcsLabels {
  /** Event title, e.g. "Double Feature: In the Mood for Love + Fallen Angels". */
  summary: string;
  /** Location text when there is no venue (MUBI / home). */
  location: string;
  /** Free text appended to the description (who invited whom). */
  description?: string;
}

/** Escape TEXT values: backslash, semicolon, comma and newlines (RFC 5545 §3.3.11). */
export function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold content lines at 75 octets (UTF-8), continuation lines start with a space (§3.1). */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let curBytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74; // continuation lines lose one octet to the leading space
    if (curBytes + b > limit) {
      out.push(cur);
      cur = "";
      curBytes = 0;
    }
    cur += ch;
    curBytes += b;
  }
  out.push(cur);
  return out.map((l, i) => (i === 0 ? l : ` ${l}`)).join("\r\n");
}

const two = (n: number) => String(n).padStart(2, "0");

/** `20261205T210000` (wall-clock, for TZID properties). */
function floating(d: Date): string {
  return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
}

/** `20261203T020000Z` */
function utcStamp(d: Date): string {
  return `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}T${two(d.getUTCHours())}${two(d.getUTCMinutes())}${two(d.getUTCSeconds())}Z`;
}

export function buildIcs(invite: ScreeningInvite, uid: string, labels: IcsLabels, now = new Date()): string {
  const start = parseLocalIso(invite.when);
  if (Number.isNaN(start.getTime())) throw new Error(`Invalid screening time: ${invite.when}`);
  const end = new Date(start.getTime() + totalRuntime(invite.films) * 60_000);
  const films = invite.films.map((f, i) => `${String(i + 1).padStart(2, "0")}. ${f.title} (${f.year})${f.director ? ` · ${f.director}` : ""}${f.runtime ? ` · ${f.runtime} min` : ""}`);
  const description = [...films, invite.note ? `\n“${invite.note}”` : "", labels.description ?? "", "Meetboxd"].filter(Boolean).join("\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Meetboxd//Screening Invite//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    `TZID:${ICS_TZID}`,
    "BEGIN:STANDARD",
    "DTSTART:20160907T000000",
    "TZOFFSETFROM:+0300",
    "TZOFFSETTO:+0300",
    "TZNAME:+03",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${uid}@meetboxd`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART;TZID=${ICS_TZID}:${floating(start)}`,
    `DTEND;TZID=${ICS_TZID}:${floating(end)}`,
    `SUMMARY:${escapeText(labels.summary)}`,
    `LOCATION:${escapeText(invite.venue || labels.location)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `STATUS:${invite.status === "accepted" ? "CONFIRMED" : "TENTATIVE"}`,
    "TRANSP:OPAQUE",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT1H",
    `DESCRIPTION:${escapeText(labels.summary)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

/** Save the invite as `meetboxd-<films>.ics` (browser only). */
export function downloadIcs(ics: string, filename: string) {
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function icsFilename(invite: ScreeningInvite): string {
  const slug = invite.films
    .map((f) =>
      f.title
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    )
    .join("+");
  return `meetboxd-${slug || "screening"}.ics`;
}
