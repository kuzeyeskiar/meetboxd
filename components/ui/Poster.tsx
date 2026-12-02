"use client";

import { useEffect, useState } from "react";
import { cachedPoster, isTmdbEnabled, resolvePoster } from "@/lib/tmdb";
import type { Film } from "@/lib/types";
import { cn, filmKey } from "@/lib/utils";

/**
 * Poster artwork for a film.
 * Always renders an editorial, Criterion-style poster built from the film's
 * palette. When a real poster is known (TMDB) it fades in on top — and if it
 * fails to load it's simply dropped. A broken image is never shown.
 */
export function Poster({
  film,
  className,
  rounded = "rounded-md",
  priority = false,
}: {
  film: Film;
  className?: string;
  rounded?: string;
  priority?: boolean;
}) {
  const url = usePosterUrl(film);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const showImg = url && failed !== url;

  return (
    <div
      className={cn("poster-box relative aspect-[2/3] self-start overflow-hidden bg-card-2", rounded, className)}
      style={{ boxShadow: "var(--shadow-poster)" }}
    >
      <EditorialPoster film={film} />
      {showImg && (
        // eslint-disable-next-line @next/next/no-img-element -- remote TMDB art with graceful fallback
        <img
          src={url}
          alt=""
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(url)}
          onError={() => setFailed(url)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
            loaded === url ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/10" />
      <span className="sr-only">
        {film.title} ({film.year})
      </span>
    </div>
  );
}

function usePosterUrl(film: Film): string | null {
  const key = filmKey(film);
  const known = cachedPoster(film);
  const [resolved, setResolved] = useState<{ key: string; url: string | null } | null>(null);
  useEffect(() => {
    if (known !== undefined || !isTmdbEnabled()) return;
    let alive = true;
    resolvePoster(film).then((url) => alive && setResolved({ key, url }));
    return () => {
      alive = false;
    };
  }, [film, key, known]);
  if (known !== undefined) return known;
  return resolved?.key === key ? resolved.url : null;
}

/** Typographic poster generated from palette + motif. */
export function EditorialPoster({ film }: { film: Film }) {
  const { bg, fg, accent } = film.palette;
  return (
    <div lang="en" className="absolute inset-0 select-none" style={{ background: bg, color: fg }} aria-hidden>
      <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <Motif motif={film.motif} fg={fg} accent={accent} bg={bg} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-[3cqw] p-[8cqw]">
        <span className="poster-meta font-semibold uppercase opacity-70">{film.director || "—"}</span>
        <span className="poster-title font-serif" style={{ textWrap: "balance" }}>
          {film.title}
        </span>
        <span className="poster-meta font-medium tabular-nums opacity-60">{film.year}</span>
      </div>
    </div>
  );
}

function Motif({ motif, fg, accent, bg }: { motif: Film["motif"]; fg: string; accent: string; bg: string }) {
  switch (motif) {
    case "sun":
      return (
        <>
          <circle cx="100" cy="102" r="58" fill={accent} />
          <line x1="22" y1="160" x2="178" y2="160" stroke={fg} strokeOpacity=".5" strokeWidth="1.2" />
          <rect x="0" y="160" width="200" height="140" fill={bg} />
        </>
      );
    case "split":
      return (
        <>
          <rect x="0" y="0" width="100" height="186" fill={accent} />
          <circle cx="132" cy="76" r="20" fill={fg} fillOpacity=".85" />
          <line x1="100" y1="0" x2="100" y2="186" stroke={fg} strokeOpacity=".3" />
        </>
      );
    case "bands":
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x="0" y={20 + i * 30} width="200" height="16" fill={accent} fillOpacity={1 - i * 0.18} />
          ))}
        </>
      );
    case "grid":
      return (
        <>
          {Array.from({ length: 16 }).map((_, i) => {
            const x = 30 + (i % 4) * 37;
            const y = 22 + Math.floor(i / 4) * 37;
            return <rect key={i} x={x} y={y} width="28" height="28" fill={i === 6 ? accent : "none"} stroke={fg} strokeOpacity=".35" />;
          })}
        </>
      );
    case "diagonal":
      return (
        <>
          <polygon points="0,150 200,10 200,70 0,210" fill={accent} />
          <circle cx="54" cy="58" r="10" fill={fg} fillOpacity=".8" />
        </>
      );
    case "frame":
      return (
        <>
          <rect x="20" y="20" width="160" height="150" fill="none" stroke={fg} strokeOpacity=".45" />
          <rect x="54" y="48" width="92" height="94" fill={accent} />
          <rect x="54" y="48" width="92" height="94" fill="none" stroke={fg} strokeOpacity=".3" transform="translate(8 8)" />
        </>
      );
    case "orbit":
      return (
        <>
          {[64, 48, 32].map((r, i) => (
            <circle key={r} cx="100" cy="96" r={r} fill="none" stroke={accent} strokeWidth={i === 0 ? 2 : 1.2} strokeOpacity={1 - i * 0.2} />
          ))}
          <circle cx="100" cy="96" r="12" fill={accent} />
          <circle cx="152" cy="62" r="5" fill={fg} />
        </>
      );
    case "stack":
      return (
        <>
          <rect x="36" y="30" width="104" height="104" fill={accent} fillOpacity=".35" />
          <rect x="50" y="44" width="104" height="104" fill={accent} fillOpacity=".6" />
          <rect x="64" y="58" width="104" height="104" fill={accent} />
        </>
      );
  }
}
