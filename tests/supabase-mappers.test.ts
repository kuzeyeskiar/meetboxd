import { describe, expect, it } from "vitest";
import { film } from "@/data/films";
import { SEED_PROFILES } from "@/data/profiles";
import { dataUrlToBytes, fromMessage, fromProfile, toMatch, toMessage, toProfile, type MatchRow, type ProfileRow } from "@/lib/services/supabase-mappers";
import type { Message } from "@/lib/types";

describe("Supabase row mapping", () => {
  const defne = SEED_PROFILES.find((p) => p.id === "defne")!;

  it("writes a profile row with the watchlist and English text, and reads it back", () => {
    const row = fromProfile(defne, "uid-1");
    expect(row.id).toBe("uid-1");
    expect(row.bio).toBe((defne.bio as { en: string }).en);
    expect(row.watchlist).toHaveLength(defne.watchlist!.length);
    expect(row.four_favorites).toHaveLength(4);
    expect(row.double_feature?.note).toBe("Midnight, neon, and a jukebox. Then noodles.");
    const back = toProfile({ ...row, created_at: "2026-12-03T00:00:00Z" } as ProfileRow);
    expect(back.watchlist?.map((f) => f.id)).toEqual(defne.watchlist!.map((f) => f.id));
    expect(back.username).toBe(defne.username);
  });

  it("caps arrays to what the schema allows", () => {
    const many = Array.from({ length: 12 }, () => film("stalker"));
    const row = fromProfile({ ...defne, watchlist: many, topFive: many, directors: ["a", "b", "c", "d"] }, "u");
    expect(row.watchlist).toHaveLength(8);
    expect(row.top_five).toHaveLength(5);
    expect(row.favorite_directors).toHaveLength(3);
  });

  it("maps matches from either side", () => {
    const r: MatchRow = { id: "m", user_a: "a", user_b: "b", score: null, via: "super", a_last_read_at: "1", b_last_read_at: "2", created_at: "0" };
    expect(toMatch(r, "a")).toMatchObject({ profileId: "b", lastReadAt: "1", score: 0, via: "super" });
    expect(toMatch(r, "b")).toMatchObject({ profileId: "a", lastReadAt: "2" });
  });

  it("round-trips a screening invite message", () => {
    const m: Message = {
      id: "x",
      matchId: "m",
      from: "me",
      kind: "invite",
      invite: { films: [film("stalker")], format: "home", when: "2026-12-04T21:00", status: "pending" },
      at: "2026-12-03T00:00:00Z",
    };
    const row = fromMessage(m, "me-id");
    expect(row).toMatchObject({ sender_id: "me-id", kind: "invite", body: null, film: null });
    expect(toMessage(row, "me-id")).toEqual(m);
    expect(toMessage(row, "someone-else").from).toBe("them");
  });

  it("decodes data-URL portraits for Storage uploads", () => {
    const d = dataUrlToBytes("data:image/jpeg;base64,/9j/4AAQ");
    expect(d?.type).toBe("image/jpeg");
    expect(Array.from(d!.bytes.slice(0, 3))).toEqual([0xff, 0xd8, 0xff]);
    expect(dataUrlToBytes("https://images.unsplash.com/x")).toBeNull();
  });
});
