import { describe, expect, it } from "vitest";
import { SEED_PROFILES } from "@/data/profiles";
import { activeFilterCount, candidateCities, matchesFilters } from "@/lib/filters";
import { lastUndoable } from "@/lib/swipes";
import { seedLikesBack } from "@/lib/services/demo-engine";
import { DEFAULT_FILTERS, type Profile } from "@/lib/types";

const byId = (id: string) => SEED_PROFILES.find((p) => p.id === id)!;

describe("filters", () => {
  it("lets everyone through by default", () => {
    expect(SEED_PROFILES.every((p) => matchesFilters(p, null, DEFAULT_FILTERS))).toBe(true);
    expect(activeFilterCount(DEFAULT_FILTERS)).toBe(0);
  });

  it("mode 'date' includes date + both, excludes buddy", () => {
    const f = { ...DEFAULT_FILTERS, mode: "date" as const };
    expect(matchesFilters(byId("lena"), null, f)).toBe(true); // date
    expect(matchesFilters(byId("defne"), null, f)).toBe(true); // both
    expect(matchesFilters(byId("mert"), null, f)).toBe(false); // buddy
  });

  it("filters by genre, era and minimum score", () => {
    expect(matchesFilters(byId("lena"), null, { ...DEFAULT_FILTERS, genres: ["horror"] })).toBe(true);
    expect(matchesFilters(byId("camille"), null, { ...DEFAULT_FILTERS, genres: ["horror"] })).toBe(false);
    expect(matchesFilters(byId("nell"), null, { ...DEFAULT_FILTERS, eras: ["classic"] })).toBe(true);
    expect(matchesFilters(byId("zeynep"), null, { ...DEFAULT_FILTERS, eras: ["classic"] })).toBe(false);
    const fakeCompat = { score: 40 } as Parameters<typeof matchesFilters>[1];
    expect(matchesFilters(byId("zeynep"), fakeCompat, { ...DEFAULT_FILTERS, minScore: 50 })).toBe(false);
  });
});

describe("vibe filter", () => {
  it("keeps profiles whose atmosphere matches", () => {
    expect(matchesFilters(byId("lena"), null, { ...DEFAULT_FILTERS, vibes: ["unsettling"] })).toBe(true);
    expect(matchesFilters(byId("nil"), null, { ...DEFAULT_FILTERS, vibes: ["unsettling"] })).toBe(false);
    expect(activeFilterCount({ ...DEFAULT_FILTERS, vibes: ["cozy"], eras: ["classic"] })).toBe(1);
  });
});

describe("city filter", () => {
  it("keeps only people in the chosen city, whatever the spelling", () => {
    const f = { ...DEFAULT_FILTERS, city: "İstanbul" };
    const kept = SEED_PROFILES.filter((p) => matchesFilters(p, null, f));
    expect(kept.length).toBeGreaterThanOrEqual(6);
    expect(kept.every((p) => p.city === "Istanbul")).toBe(true);
    expect(matchesFilters(byId("kerem"), null, { ...DEFAULT_FILTERS, city: "Ankara" })).toBe(true);
    expect(matchesFilters(byId("kerem"), null, { ...DEFAULT_FILTERS, city: "Izmir" })).toBe(false);
    expect(activeFilterCount({ ...DEFAULT_FILTERS, city: "Izmir" })).toBe(1);
  });

  it("combines city with mode and genres", () => {
    const f = { ...DEFAULT_FILTERS, city: "Izmir", mode: "date" as const, genres: ["horror" as const] };
    expect(SEED_PROFILES.filter((p) => matchesFilters(p, null, f)).map((p) => p.id)).toEqual(["ece"]);
    expect(activeFilterCount(f)).toBe(3);
  });

  it("derives the city list from the people in it, most populated first", () => {
    const cities = candidateCities(SEED_PROFILES);
    expect(cities[0]!.city).toBe("Istanbul");
    expect(cities.map((c) => c.city)).toEqual(expect.arrayContaining(["Ankara", "Izmir", "Berlin"]));
    expect(candidateCities([{ ...byId("ece"), city: "İzmir" }, byId("emre")])).toEqual([{ city: "İzmir", count: 2 }]);
  });
});

describe("undo", () => {
  const at = (m: number) => new Date(Date.UTC(2026, 11, 3, 0, m)).toISOString();
  it("reverts the latest swipe, but never one that became a match", () => {
    const swipes = [
      { profileId: "a", action: "like" as const, at: at(1) },
      { profileId: "b", action: "pass" as const, at: at(3) },
      { profileId: "c", action: "super" as const, at: at(2) },
    ];
    expect(lastUndoable(swipes, [])?.profileId).toBe("b");
    const match = { id: "m", profileId: "b", createdAt: at(3), score: 80, via: "like" as const, lastReadAt: at(3) };
    expect(lastUndoable(swipes, [match])).toBeNull();
    expect(lastUndoable([], [])).toBeNull();
  });
});

describe("demo like-back engine", () => {
  const me = { username: "tester" } as Profile;
  it("never matches on a pass and is deterministic", () => {
    for (const p of SEED_PROFILES) {
      expect(seedLikesBack(me, p, "pass", 99)).toBe(false);
      expect(seedLikesBack(me, p, "like", 70)).toBe(seedLikesBack(me, p, "like", 70));
    }
  });
  it("a Double Feature invite is at least as likely to land as a like", () => {
    for (const p of SEED_PROFILES) if (seedLikesBack(me, p, "like", 50)) expect(seedLikesBack(me, p, "super", 50)).toBe(true);
  });
});
