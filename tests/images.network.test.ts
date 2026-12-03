/**
 * Live check that every image URL Meetboxd ships answers 200 with an image:
 * catalog posters, trailer stills, director portraits and profile portraits, both the stored
 * URL and the CDN-sized variant the UI actually requests.
 *
 *   npm run verify:images
 *
 * Skipped in the regular `npm test` run (it needs the network).
 */
import { describe, expect, it } from "vitest";
import { FILMS } from "@/data/films";
import { SAMPLE_PROFILE_DRAFT, SEED_PROFILES } from "@/data/profiles";
import { DIRECTORS } from "@/data/taxonomy";
import { sizedImage } from "@/lib/images";

const enabled = Boolean(process.env.VERIFY_IMAGES);

type Check = { label: string; url: string };

function checks(): Check[] {
  const out: Check[] = [];
  for (const f of FILMS) {
    out.push({ label: `poster · ${f.title}`, url: f.posterUrl! });
    out.push({ label: `poster@384 · ${f.title}`, url: sizedImage(f.posterUrl!, 384) });
    if (f.still) {
      out.push({ label: `still · ${f.title}`, url: f.still });
      out.push({ label: `still@640 · ${f.title}`, url: sizedImage(f.still, 640) });
    }
  }
  for (const d of DIRECTORS) {
    if (!d.photo) continue; // IMDb has no portrait: the UI shows the name alone
    out.push({ label: `director · ${d.name}`, url: d.photo! });
    out.push({ label: `director@96 · ${d.name}`, url: sizedImage(d.photo!, 96, { ratio: 1.25 }) });
  }
  for (const p of [...SEED_PROFILES, { displayName: "Sample (Deniz)", photo: SAMPLE_PROFILE_DRAFT.photo }]) {
    out.push({ label: `portrait · ${p.displayName}`, url: p.photo! });
    out.push({ label: `portrait@828 · ${p.displayName}`, url: sizedImage(p.photo!, 828, { ratio: 1.25 }) });
  }
  return out;
}

async function probe(url: string): Promise<{ status: number; type: string }> {
  // HEAD is enough for all three CDNs; fall back to GET if a host ever refuses it.
  let res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(20_000) });
  if (res.status === 405 || res.status === 403) res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  return { status: res.status, type: res.headers.get("content-type") ?? "" };
}

describe.skipIf(!enabled)("every shipped image URL resolves", () => {
  it(
    "answers 200 image/* for posters, director portraits and profile portraits",
    async () => {
      const all = checks();
      const failures: string[] = [];
      const queue = [...all];
      await Promise.all(
        Array.from({ length: 8 }, async () => {
          for (let c = queue.shift(); c; c = queue.shift()) {
            try {
              const { status, type } = await probe(c.url);
              if (status !== 200 || !type.startsWith("image/")) failures.push(`${status} ${type || "-"} · ${c.label} · ${c.url}`);
            } catch (err) {
              failures.push(`ERR ${(err as Error).message} · ${c.label} · ${c.url}`);
            }
          }
        }),
      );
      console.info(`[verify:images] checked ${all.length} URLs, ${failures.length} failed`);
      expect(failures).toEqual([]);
    },
    180_000,
  );
});
