"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { posterLoader } from "@/lib/images";
import { useI18n } from "@/lib/i18n";
import { filmTitle, filmTitleLang } from "@/lib/locale-text";
import { cachedPoster, resolvePoster } from "@/lib/tmdb";
import type { Film } from "@/lib/types";
import { cn, filmKey } from "@/lib/utils";

/**
 * Real 2:3 poster art (IMDb / TMDB CDNs, sized at the edge), sharp corners,
 * hairline edge. The box is sized before the image arrives, so nothing shifts.
 * If a film genuinely has no poster (or the CDN fails), a typographic slate
 * stands in. Never invented artwork.
 */
export function Poster({
  film,
  className,
  sizes = "160px",
  preload = false,
}: {
  film: Film;
  className?: string;
  /** Rendered width hint for the srcset, e.g. "(min-width: 1024px) 160px, 22vw". */
  sizes?: string;
  preload?: boolean;
  /** @deprecated corners are always square */
  rounded?: string;
  /** @deprecated no shadows in this system */
  shadow?: boolean;
}) {
  const url = usePosterUrl(film);
  const [state, setState] = useState<{ url: string | null; status: "loaded" | "failed" } | null>(null);
  const loaded = state?.url === url && state.status === "loaded";
  const failed = state?.url === url && state.status === "failed";

  return (
    <div className={cn("relative aspect-[2/3] shrink-0 self-start overflow-hidden bg-card-2", className)}>
      {!url || failed ? (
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
      <span className="pointer-events-none absolute inset-0 media-edge" aria-hidden />
    </div>
  );
}

/** Title slate for a film without art. */
function PosterSlate({ film }: { film: Film }) {
  const { locale } = useI18n();
  return (
    <div className="absolute inset-0 flex flex-col justify-end border border-line bg-card p-[9%] [container-type:inline-size]" role="img" aria-label={`${film.title} (${film.year})`}>
      <span lang={filmTitleLang(film, locale)} className="display text-paper/90" style={{ fontSize: "clamp(10px, 17cqw, 40px)" }}>
        {filmTitle(film, locale)}
      </span>
      <span className="mt-[6%] font-mono text-mist tabular-nums" style={{ fontSize: "clamp(7px, 7cqw, 12px)" }}>
        {film.year || ""}
      </span>
    </div>
  );
}

/** 16:9 frame from the film's official trailer (catalog films that have one). */
export function Still({ film, className, sizes = "320px" }: { film: Film; className?: string; sizes?: string }) {
  const [loaded, setLoaded] = useState(false);
  if (!film.still) return null;
  return (
    <div className={cn("relative aspect-video overflow-hidden bg-card-2", className)}>
      <Image
        src={film.still}
        alt={`${film.title} (${film.year})`}
        loader={posterLoader}
        fill
        sizes={sizes}
        draggable={false}
        data-loaded={loaded}
        onLoad={() => setLoaded(true)}
        className="img-fade object-cover"
      />
      <span className="pointer-events-none absolute inset-0 media-edge" aria-hidden />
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
