import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";

/**
 * Barlow Condensed for `next/og` images (Satori reads WOFF, not WOFF2), from
 * the same @fontsource package the app ships. Literal paths so output file
 * tracing picks them up; cached so the images prerender at build time.
 */
async function loadFonts(): Promise<[ArrayBuffer, ArrayBuffer]> {
  "use cache";
  cacheLife("max");
  const dir = join(process.cwd(), "node_modules", "@fontsource", "barlow-condensed", "files");
  const [bold, medium] = await Promise.all([readFile(join(dir, "barlow-condensed-latin-800-normal.woff")), readFile(join(dir, "barlow-condensed-latin-500-normal.woff"))]);
  const copy = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  return [copy(bold), copy(medium)];
}

export async function ogFonts() {
  const [bold, medium] = await loadFonts();
  return [
    { name: "Barlow Condensed", data: bold, weight: 800 as const, style: "normal" as const },
    { name: "Barlow Condensed", data: medium, weight: 500 as const, style: "normal" as const },
  ];
}
