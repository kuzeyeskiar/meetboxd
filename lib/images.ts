/**
 * CDN-native image sizing.
 *
 * Every image host Meetboxd uses resizes on the edge, so we ask the CDN for the
 * exact width we render instead of routing multi-megabyte originals (some IMDb
 * posters are 8100×12000) through a server optimizer:
 *
 * - m.media-amazon.com (IMDb):  `…@._V1_QL75_UX342_.jpg`
 * - image.tmdb.org:             `/t/p/w342/…`
 * - images.unsplash.com:        `?w=…&h=…&fit=crop&crop=faces&auto=format`
 *
 * `cdnLoader` plugs this into `next/image`, which then builds a proper
 * `srcset` from `sizes`. Unknown hosts and data URLs pass through untouched.
 */
import type { ImageLoaderProps } from "next/image";

const TMDB_SIZES = [92, 154, 185, 342, 500, 780] as const;

export interface SizeOptions {
  /** Target height/width ratio for crops (Unsplash only), e.g. 1.25 for 4:5. */
  ratio?: number;
  quality?: number;
}

export function sizedImage(url: string, width: number, { ratio, quality = 75 }: SizeOptions = {}): string {
  if (!url || url.startsWith("data:") || url.startsWith("blob:")) return url;
  const w = Math.max(16, Math.round(width));

  if (url.includes("m.media-amazon.com/images/")) {
    // Replace any existing size/crop suffix with a width-only resize.
    return url.replace(/\._V1_[^/]*?\.(jpg|jpeg|png|webp)$/i, `._V1_QL${quality}_UX${w}_.$1`);
  }

  if (url.includes("image.tmdb.org/t/p/")) {
    // Profile photos are stored as `h632` (see lib/cinema/tmdb.ts); they only come in w45/w185/h632.
    if (url.includes("/t/p/h632/")) return w <= 185 ? url.replace("/t/p/h632/", "/t/p/w185/") : url;
    const pick = TMDB_SIZES.find((s) => s >= w) ?? TMDB_SIZES[TMDB_SIZES.length - 1];
    return url.replace(/\/t\/p\/[a-z0-9]+\//, `/t/p/w${pick}/`);
  }

  if (url.includes("images.unsplash.com/")) {
    const u = new URL(url);
    u.searchParams.set("w", String(w));
    if (ratio) u.searchParams.set("h", String(Math.round(w * ratio)));
    u.searchParams.set("fit", "crop");
    u.searchParams.set("crop", "faces,entropy");
    u.searchParams.set("auto", "format");
    u.searchParams.set("q", String(quality));
    return u.toString();
  }

  return url;
}

/** `next/image` loader for poster art (2:3). */
export function posterLoader({ src, width, quality }: ImageLoaderProps): string {
  return sizedImage(src, width, { quality: quality ?? 75 });
}

/** `next/image` loader for portraits; Unsplash crops to 4:5 around faces. */
export function portraitLoader({ src, width, quality }: ImageLoaderProps): string {
  return sizedImage(src, width, { ratio: 1.25, quality: quality ?? 75 });
}

/** Hosts the app loads images from (mirrors `images.remotePatterns`). */
export const IMAGE_HOSTS = ["m.media-amazon.com", "image.tmdb.org", "images.unsplash.com"] as const;
