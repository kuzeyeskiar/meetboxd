import { describe, expect, it } from "vitest";
import { SEED_PROFILES } from "@/data/profiles";
import { backupFilename, BackupError, createBackup, parseBackup, serializeBackup } from "@/lib/backup";
import { DEFAULT_FILTERS, type Snapshot } from "@/lib/types";

const snap: Snapshot = {
  profile: { ...SEED_PROFILES[0]!, id: "me", username: "kuzeyreels" },
  swipes: [{ profileId: "mert", action: "like", at: "2026-12-03T00:00:00.000Z" }],
  matches: [{ id: "m1", profileId: "mert", createdAt: "2026-12-03T00:00:00.000Z", score: 72, via: "like", lastReadAt: "2026-12-03T00:00:00.000Z" }],
  messages: [{ id: "x", matchId: "m1", from: "me", kind: "text", text: "Kış Uykusu?", at: "2026-12-03T00:01:00.000Z" }],
  filters: { ...DEFAULT_FILTERS, city: "Istanbul" },
};

describe("JSON backup", () => {
  it("round-trips the whole snapshot, Turkish text included", () => {
    const back = parseBackup(serializeBackup(snap, new Date("2026-12-03T02:00:00Z")));
    expect(back).toEqual(snap);
    expect(createBackup(snap).format).toBe("meetboxd-backup");
    expect(backupFilename(snap.profile, new Date("2026-12-03T02:00:00Z"))).toBe("meetboxd-kuzeyreels-2026-12-03.json");
  });

  it("loads older backups that predate newer fields", () => {
    const old = JSON.parse(serializeBackup(snap));
    delete old.data.filters.city;
    delete old.data.profile.watchlist;
    const back = parseBackup(JSON.stringify(old));
    expect(back.filters.city).toBe("any");
    expect(back.profile?.watchlist).toBeUndefined();
  });

  it("rejects junk with a reason", () => {
    const code = (text: string) => {
      try {
        parseBackup(text);
        return "ok";
      } catch (e) {
        return (e as BackupError).code;
      }
    };
    expect(code("{nope")).toBe("not-json");
    expect(code(JSON.stringify({ hello: "world" }))).toBe("not-a-backup");
    expect(code(JSON.stringify({ ...createBackup(snap), version: 99 }))).toBe("newer-version");
    expect(code(JSON.stringify(createBackup({ ...snap, profile: { ...snap.profile!, favorites: [] } })))).toBe("invalid-profile");
  });

  it("drops malformed rows instead of failing the whole restore", () => {
    const raw = JSON.parse(serializeBackup(snap));
    raw.data.messages.push({ nonsense: true });
    raw.data.swipes.push(42);
    const back = parseBackup(JSON.stringify(raw));
    expect(back.messages).toHaveLength(1);
    expect(back.swipes).toHaveLength(1);
  });
});
