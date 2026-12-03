"use client";

import Image from "next/image";
import { directorProfile } from "@/lib/cinema/catalog";
import { portraitLoader } from "@/lib/images";
import { personLang } from "@/lib/locale-text";
import { cn } from "@/lib/utils";

/**
 * A director's square grayscale portrait. When IMDb has none, a typographic
 * name slate stands in (like a poster without art): never initials, never a
 * silhouette.
 */
export function DirectorFace({ name, photo, size, className, fill = false }: { name: string; photo?: string; size?: number; className?: string; fill?: boolean }) {
  const src = photo ?? directorProfile(name)?.photo;
  const box = fill ? undefined : { width: size, height: size };
  return (
    <span className={cn("relative block shrink-0 overflow-hidden bg-card-2", fill && "aspect-square w-full", className)} style={box}>
      {src ? (
        <Image src={src} alt={name} loader={portraitLoader} fill sizes={fill ? "(min-width: 768px) 200px, 30vw" : `${size}px`} className="object-cover object-top grayscale" />
      ) : (
        <span lang={personLang(name)} className="absolute inset-0 flex items-end border border-line p-[8%] [container-type:inline-size]" role="img" aria-label={name}>
          <span className="display text-paper/80" style={{ fontSize: "clamp(8px, 16cqw, 34px)" }}>
            {name.split(/\s+/).slice(-1)[0]}
          </span>
        </span>
      )}
      <span className="pointer-events-none absolute inset-0 media-edge" aria-hidden />
    </span>
  );
}
