import { describe, expect, it } from "vitest";
import { SEED_PROFILES } from "@/data/profiles";
import { activeFilterCount, matchesFilters } from "@/lib/filters";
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
