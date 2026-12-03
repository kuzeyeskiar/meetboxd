"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { posterLoader } from "@/lib/images";
import { cachedPoster, resolvePoster } from "@/lib/tmdb";
import type { Film } from "@/lib/types";
import { cn, filmKey } from "@/lib/utils";

/**
 * Real 2:3 poster art (IMDb / TMDB CDNs, sized at the edge).
 * The box is sized before the image arrives, so nothing shifts; the art fades
 * in once decoded. If a film genuinely has no poster, or the CDN fails, a
 * quiet typographic slate (title + year) stands in. Never invented artwork.
 */
export function Poster({
  film,
  className,
  rounded = "rounded-md",
  sizes = "160px",
  preload = false,
  shadow = true,
}: {
  film: Film;
  className?: string;
  rounded?: string;
  /** Rendered width hint for the srcset, e.g. "(min-width: 640px) 120px, 22vw". */
  sizes?: string;
  preload?: boolean;
  shadow?: boolean;
}) {
  const url = usePosterUrl(film);
  const [state, setState] = useState<{ url: string | null; status: "loaded" | "failed" } | null>(null);
  const loaded = state?.url === url && state.status === "loaded";
  const failed = state?.url === url && state.status === "failed";
  const showSlate = !url || failed;

  return (
    <div
      className={cn("relative aspect-[2/3] shrink-0 self-start overflow-hidden bg-card-2", rounded, className)}
      style={shadow ? { boxShadow: "var(--shadow-poster)" } : undefined}
    >
      {showSlate ? (
        <PosterSlate film={film} />
      ) : (
        <Image
          key={url}
          src={url}
          alt={`${film.title} (${film.year}) poster`}
          loader={posterLoader}
          fill
          sizes={sizes}
          preload={preload}
          draggable={false}
          data-loaded={loaded}
          onLoad={() => setState({ url, status: "loaded" })}
          onError={() => setState({ url, status: "failed" })}
          className="img-fade object-cover"
        />
      )}
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] media-edge" aria-hidden />
    </div>
  );
}

/** Title card for a film without art: a slate, not a fake poster. */
function PosterSlate({ film }: { film: Film }) {
  return (
    <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-b from-card-2 to-card p-[9%] [container-type:inline-size]" role="img" aria-label={`${film.title} (${film.year})`}>
      <span className="font-serif leading-[0.95] text-paper/90" style={{ fontSize: "clamp(9px, 15cqw, 34px)" }}>
        {film.title}
      </span>
      <span className="mt-[6%] tabular-nums text-mist" style={{ fontSize: "clamp(7px, 7.5cqw, 13px)" }}>
        {film.year || ""}
      </span>
    </div>
  );
}

/** Known poster → render immediately. Unknown (older saved films) → look it up once via /api/cinema/search. */
function usePosterUrl(film: Film): string | null {
  const key = filmKey(film);
  const known = cachedPoster(film);
  const [resolved, setResolved] = useState<{ key: string; url: string | null } | null>(null);
  useEffect(() => {
    if (known !== undefined || !film.title || !film.year) return;
    let alive = true;
    resolvePoster(film).then((url) => alive && setResolved({ key, url }));
    return () => {
      alive = false;
    };
  }, [film, key, known]);
  if (known !== undefined) return known;
  return resolved?.key === key ? resolved.url : null;
}
