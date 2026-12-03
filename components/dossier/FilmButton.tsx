"use client";

import type { ReactNode } from "react";
import { useDossier } from "@/lib/dossier";
import type { Film } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Wrap any poster or title: a click opens the Film Dossier. */
export function FilmButton({ film, children, className, label }: { film: Film; children: ReactNode; className?: string; label?: string }) {
  const { openFilm } = useDossier();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openFilm(film);
      }}
      aria-label={label ?? `${film.title} (${film.year})`}
      className={cn("press block w-full cursor-pointer text-left", className)}
    >
      {children}
    </button>
  );
}

/** Wrap a director's name or portrait: a click opens the Auteur Dossier. */
export function AuteurButton({ name, children, className }: { name: string; children: ReactNode; className?: string }) {
  const { openAuteur } = useDossier();
  if (!name) return <>{children}</>;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openAuteur(name);
      }}
      aria-label={name}
      className={cn("press block w-full cursor-pointer text-left", className)}
    >
      {children}
    </button>
  );
}
