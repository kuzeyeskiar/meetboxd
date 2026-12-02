import { describe, expect, it } from "vitest";
import en from "@/lib/i18n/en";
import tr from "@/lib/i18n/tr";

function shape(obj: unknown, path = ""): string[] {
  if (typeof obj === "function") return [`${path}:fn${(obj as (...a: unknown[]) => unknown).length}`];
  if (Array.isArray(obj)) return obj.flatMap((v, i) => shape(v, `${path}[${i}]`));
  if (obj && typeof obj === "object") return Object.entries(obj).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k));
  return [`${path}:${typeof obj}`];
}

describe("dictionaries", () => {
  it("TR mirrors the EN structure exactly", () => {
    expect(shape(tr)).toEqual(shape(en));
  });

  it("has no empty strings", () => {
    const walk = (o: unknown): string[] =>
      typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(walk) : [];
    for (const s of [...walk(en), ...walk(tr)]) expect(s.trim().length).toBeGreaterThan(0);
  });

  it("carries the Letterboxd disclaimer in both languages", () => {
    expect(en.footer.disclaimer).toMatch(/not affiliated with Letterboxd/);
    expect(tr.footer.disclaimer).toMatch(/Letterboxd ile resmi bir bağlantısı yoktur/);
  });
});
