import { describe, expect, it } from "vitest";
import { film } from "@/data/films";
import { SEED_PROFILES } from "@/data/profiles";
import { altTitle, cityLabel, filmTitle, filmTitleLang, personLang, sameCity, upper } from "@/lib/locale-text";
import { normalize } from "@/lib/utils";

describe("Turkish casing", () => {
  it("uppercases İstanbul with a dotted capital in Turkish and a plain one in English", () => {
    expect(upper(cityLabel("Istanbul", "tr"), "tr")).toBe("İSTANBUL");
    expect(upper(cityLabel("Istanbul", "en"), "en")).toBe("ISTANBUL");
    expect(upper(cityLabel("Izmir", "tr"), "tr")).toBe("İZMİR");
    expect(upper(cityLabel("İzmir", "en"), "en")).toBe("IZMIR");
  });

  it("keeps dotless ı and the other Turkish letters intact", () => {
    expect(upper("Defne Aydın", "tr")).toBe("DEFNE AYDIN");
    expect(upper("Ayşe Korkmaz", "tr")).toBe("AYŞE KORKMAZ");
    expect(upper("Çağan Irmak", "tr")).toBe("ÇAĞAN IRMAK");
    expect(upper("Güneş Öztürk", "tr")).toBe("GÜNEŞ ÖZTÜRK");
    expect(upper("zeynep demir", "tr")).toBe("ZEYNEP DEMİR");
    expect(upper("zeynep demir", "en")).toBe("ZEYNEP DEMIR");
  });

  it("knows which names are Turkish, so they keep their İ in the English UI", () => {
    expect(personLang("Zeynep Demir")).toBe("tr");
    expect(personLang("Elif Şahin")).toBe("tr");
    expect(personLang("İrem Kaplan")).toBe("tr");
    expect(personLang("Nuri Bilge Ceylan")).toBe("tr");
    expect(personLang("Linh Trần")).toBe("en");
    expect(personLang("Marcus Bell")).toBe("en");
    expect(personLang("Wong Kar-wai")).toBe("en");
    for (const p of SEED_PROFILES.filter((x) => ["Istanbul", "Ankara", "Izmir"].includes(x.city) && !["linh", "marcus"].includes(x.id)))
      expect(personLang(p.displayName), p.displayName).toBe("tr");
  });

  it("treats every spelling of a city as the same place", () => {
    expect(sameCity("İstanbul", "Istanbul")).toBe(true);
    expect(sameCity("izmir", "İZMİR")).toBe(true);
    expect(sameCity("Ankara", "Izmir")).toBe(false);
    expect(cityLabel("London", "tr")).toBe("Londra");
    expect(cityLabel("Atlantis", "tr")).toBe("Atlantis");
  });
});

describe("film titles", () => {
  it("shows Turkish films under their original title in the Turkish UI", () => {
    const ws = film("winter-sleep");
    expect(filmTitle(ws, "en")).toBe("Winter Sleep");
    expect(filmTitle(ws, "tr")).toBe("Kış Uykusu");
    expect(altTitle(ws, "en")).toBe("Kış Uykusu");
    expect(altTitle(ws, "tr")).toBe("Winter Sleep");
    expect(filmTitleLang(ws, "tr")).toBe("tr");
  });

  it("keeps international titles English (and English-cased) in both UIs", () => {
    const d = film("drive-my-car");
    expect(filmTitle(d, "tr")).toBe("Drive My Car");
    expect(filmTitleLang(d, "tr")).toBe("en");
    expect(altTitle(d, "tr")).toBeNull();
  });

  it("folds Turkish, Polish and other non-decomposing letters for search", () => {
    expect(normalize("Kış Uykusu")).toBe("kis uykusu");
    expect(normalize("İklimler")).toBe("iklimler");
    expect(normalize("Andrzej Żuławski")).toBe("andrzej zulawski");
  });
});

describe("free text", () => {
  it("cases Turkish venue names as Turkish, foreign institutes as they are", async () => {
    const { textLang } = await import("@/lib/locale-text");
    expect(textLang("Kadıköy Sineması")).toBe("tr");
    expect(textLang("Institut français İzmir")).toBe("en");
    expect(textLang("Anthology Film Archives")).toBe("en");
  });
});
