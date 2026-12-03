"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { useState } from "react";
import { posterLoader, sizedImage } from "@/lib/images";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

type Person = Pick<Profile, "displayName" | "photo" | "favorites">;

/**
 * A person's photograph, flush inside its (sized) parent, cropped at the CDN to
 * the slot's ratio (Unsplash crops around faces). Without a photo, or if it
 * fails, their #1 favorite film's poster becomes the cover. Never initials.
 */
export function Portrait({
  person,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  preload = false,
  className,
  ratio = 1.25,
  position = "50% 30%",
  grayscale = false,
}: {
  person: Person;
  sizes?: string;
  preload?: boolean;
  className?: string;
  /** Height / width of the slot: 1.25 = 4:5 portrait, 0.62 ≈ 16:10 landscape. */
  ratio?: number;
  /** object-position for the crop */
  position?: string;
  grayscale?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const photo = person.photo && failed !== person.photo ? person.photo : null;
  const cover = person.favorites.find((f) => f.posterUrl)?.posterUrl ?? null;
  const src = photo ?? cover;
  const loader = photo ? ({ src: s, width, quality }: ImageLoaderProps) => sizedImage(s, width, { ratio, quality: quality ?? 75 }) : posterLoader;

  return (
    <div className={cn("absolute inset-0 overflow-hidden bg-card-2", className)}>
      {src && (
        <Image
          key={src}
          src={src}
          alt={photo ? person.displayName : ""}
          loader={loader}
          fill
          sizes={sizes}
          preload={preload}
          draggable={false}
          data-loaded={loaded === src}
          onLoad={() => setLoaded(src)}
          onError={() => photo && setFailed(photo)}
          className={cn("img-fade object-cover", grayscale && "grayscale", !photo && "brightness-[0.6]")}
          style={{ objectPosition: photo ? position : "50% 25%" }}
        />
      )}
    </div>
  );
}

/** Small square headshot for lists, chat headers and nav. */
export function Headshot({ person, size = 44, className }: { person: Person; size?: number; className?: string }) {
  return (
    <span className={cn("relative inline-block shrink-0 overflow-hidden bg-card-2", className)} style={{ width: size, height: size }}>
      <Portrait person={person} sizes={`${size}px`} ratio={1} position="50% 25%" />
      <span className="pointer-events-none absolute inset-0 media-edge" aria-hidden />
    </span>
  );
}
