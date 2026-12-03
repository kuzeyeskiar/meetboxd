import { describe, expect, it } from "vitest";
import { film } from "@/data/films";
import { SEED_PROFILES } from "@/data/profiles";
import { buildIcebreakers, simulateReply } from "@/lib/conversation";
import { buildIcs, escapeText, foldLine, icsFilename } from "@/lib/ics";
import { draftInvite, formatWhen, inviteSuggestions, nextFridayNight, parseLocalIso, ticketNumber, totalRuntime, venuesFor } from "@/lib/invite";
import type { Message, ScreeningInvite } from "@/lib/types";

const seed = (id: string) => SEED_PROFILES.find((p) => p.id === id)!;
const NOW = new Date(2026, 11, 3, 2, 0); // Thursday 3 Dec 2026, 02:00

const invite: ScreeningInvite = {
  films: [film("in-the-mood-for-love"), film("fallen-angels")],
  format: "cinema",
  venue: "Kadıköy Sineması",
  when: "2026-12-04T21:00",
  note: "Midnight, neon; then noodles, obviously",
  status: "pending",
};

describe("screening invite helpers", () => {
  it("adds an intermission to a double bill's runtime", () => {
    expect(totalRuntime([film("in-the-mood-for-love")])).toBe(98);
    expect(totalRuntime(invite.films)).toBe(98 + 99 + 20);
  });

  it("schedules the next Friday at 21:00, skipping a Friday show that already started", () => {
    expect(nextFridayNight(NOW)).toBe("2026-12-04T21:00");
    expect(nextFridayNight(new Date(2026, 11, 4, 22, 0))).toBe("2026-12-11T21:00");
    expect(nextFridayNight(new Date(2026, 11, 4, 20, 0))).toBe("2026-12-04T21:00");
  });

  it("formats the ticket time in both languages", () => {
    expect(formatWhen("2026-12-04T21:00", "en")).toEqual({ day: "Fri 04 Dec", time: "21:00" });
    expect(formatWhen("2026-12-04T21:00", "tr").time).toBe("21:00");
    expect(formatWhen("2026-12-04T21:00", "tr").day).toMatch(/Cum 04 Ara/);
    expect(parseLocalIso("nonsense").getTime()).toBeNaN();
  });

  it("drafts an invite around a film you both want to see, paired with their pick, at a local venue", () => {
    const elif = seed("elif");
    const emre = seed("emre");
    const d = draftInvite(elif, emre, NOW);
    expect(d.films[0]!.id).toBe("about-dry-grasses"); // on both watchlists
    expect(d.films[1]!.id).toBe("drive-my-car"); // Emre's Double Feature pick
    expect(d.venue).toBe(venuesFor("Izmir")[0]);
    expect(d.when).toBe("2026-12-04T21:00");
    expect(inviteSuggestions(elif, emre)[0]!.id).toBe("about-dry-grasses");
  });

  it("prints a stable four-digit ticket number", () => {
    expect(ticketNumber("abc")).toMatch(/^\d{4}$/);
    expect(ticketNumber("abc")).toBe(ticketNumber("abc"));
  });
});

describe(".ics export", () => {
  const ics = buildIcs(invite, "msg-1", { summary: "Double Feature: In the Mood for Love + Fallen Angels", location: "Cinema" }, new Date(Date.UTC(2026, 11, 3, 0, 0, 0)));
  const unfolded = ics.replace(/\r\n /g, "");

  it("is a valid VCALENDAR with CRLF line endings and a VTIMEZONE", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(unfolded).toContain("TZID:Europe/Istanbul");
    expect(unfolded).toContain("UID:msg-1@meetboxd");
    expect(unfolded).toContain("DTSTAMP:20261203T000000Z");
  });

  it("starts at the invite time and ends after both films and the intermission", () => {
    expect(unfolded).toContain("DTSTART;TZID=Europe/Istanbul:20261204T210000");
    // 21:00 + 217 min = 00:37 the next day
    expect(unfolded).toContain("DTEND;TZID=Europe/Istanbul:20261205T003700");
  });

  it("escapes text and carries venue, films, note and status", () => {
    expect(unfolded).toContain("LOCATION:Kadıköy Sineması");
    expect(unfolded).toContain("Midnight\\, neon\\; then noodles\\, obviously");
    expect(unfolded).toContain("01. In the Mood for Love (2000) · Wong Kar-wai · 98 min");
    expect(unfolded).toContain("STATUS:TENTATIVE");
    expect(buildIcs({ ...invite, status: "accepted" }, "x", { summary: "s", location: "l" })).toContain("STATUS:CONFIRMED");
  });

  it("folds long lines on character boundaries and escapes per RFC 5545", () => {
    const long = `DESCRIPTION:${"ş".repeat(80)}`;
    const folded = foldLine(long);
    expect(folded.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(folded.replace(/\r\n /g, "")).toBe(long);
    expect(escapeText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
    expect(icsFilename(invite)).toBe("meetboxd-in-the-mood-for-love+fallen-angels.ics");
  });

  it("refuses an invalid time", () => {
    expect(() => buildIcs({ ...invite, when: "soon" }, "x", { summary: "s", location: "l" })).toThrow();
  });
});

describe("conversation simulator", () => {
  const msg = (over: Partial<Message>): Message => ({ id: "m1", matchId: "x", from: "me", kind: "text", at: "2026-12-03T00:00:00Z", ...over });

  it("answers a screening invite in character and accepts it", () => {
    const defne = seed("defne");
    const replies = simulateReply(defne, [msg({ kind: "invite", invite })], "en");
    // In the Mood for Love is one of Defne's Four Favorites.
    expect(replies[0]!.text).toContain("In the Mood for Love");
    expect(replies[0]!.acceptsInvite).toBe("m1");
    expect(replies[1]!.text).toContain("Kadıköy Sineması");
    const tr = simulateReply(defne, [msg({ kind: "invite", invite: { ...invite, format: "mubi" } })], "tr");
    expect(tr[1]!.text).toContain("MUBI");
  });

  it("reacts to the exact pairing when neither film is one of theirs", () => {
    const lena = seed("lena");
    const r = simulateReply(lena, [msg({ kind: "invite", invite: { ...invite, films: [film("stalker"), film("solaris")] } })], "en");
    expect(r[0]!.text).toMatch(/Stalker.*Solaris/);
  });

  it("eventually sends you a screening invite for their Double Feature", () => {
    const mert = seed("mert");
    const history: Message[] = [];
    for (let i = 0; i < 3; i++) history.push(msg({ id: `me${i}`, text: "nice" }), msg({ id: `them${i}`, from: "them", text: "ok" }));
    history.push(msg({ id: "me3", text: "so" }));
    const r = simulateReply(mert, history, "en", NOW);
    const inv = r.find((d) => d.kind === "invite");
    expect(inv?.invite?.films[0]!.id).toBe("solaris");
    expect(inv?.invite?.when).toBe("2026-12-04T21:00");
    expect(inv?.invite?.status).toBe("pending");
  });

  it("offers exactly three icebreakers from what you share: a film, a both-want-to-see, an auteur", () => {
    const ib = buildIcebreakers(seed("elif"), seed("emre"), "en");
    expect(ib).toHaveLength(3);
    expect(ib[0]).toContain("Distant clearly means something to both of us"); // her Four, his last watch
    expect(ib[1]).toContain("haven't seen About Dry Grasses");
    expect(ib[2]).toContain("Nuri Bilge Ceylan");
    expect(buildIcebreakers(seed("elif"), seed("emre"), "tr")[1]).toContain("hâlâ izlemedik");
  });

  it("falls back to a playful debate about their hot take when you share little", () => {
    const ib = buildIcebreakers(seed("lena"), seed("kerem"), "en");
    expect(ib).toHaveLength(3);
    expect(ib.some((x) => x.includes("Yeşilçam melodrama"))).toBe(true);
  });
});
