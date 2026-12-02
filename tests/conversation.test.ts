import { describe, expect, it } from "vitest";
import { film } from "@/data/films";
import { SAMPLE_PROFILE_DRAFT, SEED_PROFILES } from "@/data/profiles";
import { buildIcebreakers, openerFor, simulateReply } from "@/lib/conversation";
import { describeHighlight } from "@/lib/highlights";
import { computeCompatibility } from "@/lib/compatibility";
import en from "@/lib/i18n/en";
import tr from "@/lib/i18n/tr";
import type { Message, Profile } from "@/lib/types";

const me = { ...SAMPLE_PROFILE_DRAFT, id: "me", accent: "#FF8000", createdAt: "" } as unknown as Profile;
const defne = SEED_PROFILES.find((p) => p.id === "defne")!;
const msg = (m: Partial<Message>): Message => ({ id: Math.random().toString(), matchId: "m1", from: "me", kind: "text", at: "", ...m });

describe("icebreakers", () => {
  it("draws on shared favorites, directors and hot takes, in both languages", () => {
    const enList = buildIcebreakers(me, defne, "en");
    expect(enList.length).toBeGreaterThanOrEqual(3);
    expect(enList.some((s) => s.includes("In the Mood for Love"))).toBe(true);
    expect(enList.some((s) => s.includes("Wong Kar-wai"))).toBe(true);
    const trList = buildIcebreakers(me, defne, "tr");
    expect(trList.some((s) => s.includes("sıralaması"))).toBe(true);
  });
});

describe("simulateReply", () => {
  it("gets excited when you send a film from their Four", () => {
    const r = simulateReply(defne, [msg({ kind: "film", film: film("paris-texas") })], "en");
    expect(r[0]!.text).toMatch(/Paris, Texas is in my Four/);
  });

  it("asks you to sell an unknown film", () => {
    const r = simulateReply(defne, [msg({ kind: "film", film: film("the-thing") })], "en");
    expect(r[0]!.text).toMatch(/haven't seen The Thing/);
  });

  it("reacts to mentions of their directors", () => {
    const r = simulateReply(defne, [msg({ text: "Have you seen anything by Sciamma lately?" })], "en");
    expect(r[0]!.text).toMatch(/Céline Sciamma/);
  });

  it("replies in Turkish when the UI is Turkish", () => {
    const r = simulateReply(defne, [msg({ text: "selam!" })], "tr");
    expect(r[0]!.text).toMatch(/Selam|Merhaba/);
  });

  it("writes an opener that references common ground", () => {
    expect(openerFor(defne, me, "en")).toMatch(/In the Mood for Love|Wong Kar-wai/);
  });
});

describe("describeHighlight", () => {
  it("renders every highlight as a sentence in both locales", () => {
    for (const p of SEED_PROFILES) {
      for (const h of computeCompatibility(me, p).highlights) {
        expect(describeHighlight(h, en, "en").length).toBeGreaterThan(5);
        expect(describeHighlight(h, tr, "tr").length).toBeGreaterThan(5);
      }
    }
  });
});
