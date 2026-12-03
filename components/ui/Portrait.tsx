"use client";

import Image from "next/image";
import { useState } from "react";
import { portraitLoader, posterLoader } from "@/lib/images";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

type Person = Pick<Profile, "displayName" | "photo" | "favorites">;

/**
 * A person's photograph, full-bleed inside its (sized) parent.
 * Without a photo, or if it fails, their #1 favorite film's poster becomes the
 * cover, cropped like a still. Never initials.
 */
export function Portrait({
  person,
  sizes = "(min-width: 640px) 460px, 100vw",
  preload = false,
  className,
  position = "50% 30%",
}: {
  person: Person;
  sizes?: string;
  preload?: boolean;
  className?: string;
  /** object-position for the crop */
  position?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const photo = person.photo && failed !== person.photo ? person.photo : null;
  const cover = person.favorites.find((f) => f.posterUrl)?.posterUrl ?? null;
  const src = photo ?? cover;

  return (
    <div className={cn("absolute inset-0 overflow-hidden bg-card-2", className)}>
      {src && (
        <Image
          key={src}
          src={src}
          alt={photo ? person.displayName : ""}
          loader={photo ? portraitLoader : posterLoader}
          fill
          sizes={sizes}
          preload={preload}
          draggable={false}
          data-loaded={loaded === src}
          onLoad={() => setLoaded(src)}
          onError={() => photo && setFailed(photo)}
          className={cn("img-fade object-cover", !photo && "scale-110 blur-[1px] brightness-75")}
          style={{ objectPosition: photo ? position : "50% 25%" }}
        />
      )}
    </div>
  );
}

/** Small squircle headshot for lists, chat headers and the rail. */
export function Headshot({ person, size = 44, className }: { person: Person; size?: number; className?: string }) {
  return (
    <span
      className={cn("relative inline-block shrink-0 overflow-hidden rounded-[32%] bg-card-2", className)}
      style={{ width: size, height: size }}
    >
      <Portrait person={person} sizes={`${size}px`} position="50% 25%" />
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] media-edge" aria-hidden />
    </span>
  );
}
