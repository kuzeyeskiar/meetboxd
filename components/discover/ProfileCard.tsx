"use client";

import { useRef, useState } from "react";
import type { Compatibility } from "@/lib/compatibility";
import { describeHighlight } from "@/lib/highlights";
import { useI18n } from "@/lib/i18n";
import type { Film, Profile } from "@/lib/types";
import { cn, filmKey, lt } from "@/lib/utils";
import { IconChevronDown, IconPin } from "../ui/Icons";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { FilmRating, MatchPill, ModeTag } from "../ui/primitives";

/**
 * The cinephile card: swipe deck, landing preview, onboarding preview and
 * profile page. Top half is the person, bottom half is their taste.
 */
export function ProfileCard({
  profile,
  compat,
  onMore,
  className,
  preload = false,
}: {
  profile: Profile;
  compat?: Compatibility | null;
  onMore?: () => void;
  className?: string;
  /** Preload the portrait (the top card of the deck is the LCP). */
  preload?: boolean;
}) {
  const { t, locale } = useI18n();
  const top = compat?.highlights[0];
  const commonGround = top ? describeHighlight(top, t, locale) : null;
  const hotTake = lt(profile.hotTake, locale);
  const shared = new Set(compat?.shared.favorites.map(filmKey) ?? []);

  return (
    <article
      className={cn("card-body relative flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-card", className)}
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      {/* Portrait: full bleed, takes whatever the taste section leaves (about half the card, never under 38%) */}
      <header className="relative min-h-[38%] flex-1">
        <Portrait person={profile} preload={preload} sizes="(min-width: 640px) 460px, 100vw" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgb(11 14 17 / 0.38) 0%, rgb(11 14 17 / 0) 22%, rgb(11 14 17 / 0) 46%, rgb(19 24 29 / 0.62) 72%, rgb(19 24 29 / 0.94) 92%, #13181d 100%)",
          }}
          aria-hidden
        />
        {compat && <MatchPill score={compat.score} className="absolute top-4 right-4" />}
        <div className="absolute inset-x-0 bottom-0 px-5 pb-3 sm:px-6">
          <h2 className="flex items-baseline gap-2.5 font-serif text-[2.35rem] leading-[1.02] text-paper">
            <span className="truncate" title={profile.displayName}>
              {profile.displayName}
            </span>
            <span className="shrink-0 font-sans text-[1.3rem] font-light text-paper/80 tabular-nums">{profile.age}</span>
          </h2>
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[13px] text-paper/75">
            <IconPin size={14} className="shrink-0 text-paper/60" />
            <span className="truncate" title={profile.city}>
              {profile.city}
            </span>
            <span className="text-paper/35" aria-hidden>
              ·
            </span>
            <ModeTag mode={profile.mode} className="truncate" />
          </p>
        </div>
      </header>

      {/* Taste */}
      <div className="relative flex shrink-0 flex-col px-5 pt-3 pb-3.5 sm:px-6">
        {commonGround && <p className="hide-h-680 mb-3 truncate text-[13px] text-amber">{commonGround}</p>}

        <section aria-label={t.card.fourFavorites}>
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="label">{t.card.fourFavorites}</h3>
            {shared.size > 0 && <span className="text-[12px] text-amber tabular-nums">{t.card.sharedCount(shared.size)}</span>}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {profile.favorites.slice(0, 4).map((f) => (
              <PosterTile key={f.id} film={f} shared={shared.has(filmKey(f))} />
            ))}
          </div>
        </section>

        {profile.directors.length > 0 && (
          <p className="hide-h-600 mt-3.5 truncate text-[13px] text-mist">
            <span className="mr-1.5">{t.card.directors}</span>
            <span className="font-serif text-[1.05rem] text-paper/90 italic">{profile.directors.join(", ")}</span>
          </p>
        )}

        {hotTake && (
          <figure className="hide-h-520 mt-3.5 border-l-2 border-amber pl-3.5">
            <figcaption className="label mb-0.5">{t.card.hotTake}</figcaption>
            <blockquote className="line-clamp-2 font-serif text-[1.12rem] leading-snug text-paper italic">{hotTake}</blockquote>
          </figure>
        )}

        {onMore && (
          <button
            type="button"
            onClick={onMore}
            onPointerDownCapture={(e) => e.stopPropagation()}
            className="press hit mt-1.5 -mb-1 flex h-9 items-center justify-center gap-1 self-center rounded-full px-3 text-[12px] text-mist hover:text-paper"
          >
            {t.card.more} <IconChevronDown size={14} />
          </button>
        )}
      </div>
    </article>
  );
}

/** Poster with a caption on hover (pointer) or tap (touch): title, year, IMDb rating. */
export function PosterTile({ film, shared, className, sizes = "(min-width: 640px) 100px, 22vw" }: { film: Film; shared?: boolean; className?: string; sizes?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const down = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      className={cn("group relative", className)}
      onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })}
      onClick={(e) => {
        const d = down.current;
        if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
        e.stopPropagation();
        setOpen((o) => !o);
      }}
      onMouseLeave={() => setOpen(false)}
    >
      <Poster film={film} sizes={sizes} />
      {shared && (
        <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-amber shadow-[0_0_0_2px_rgb(19_24_29)]" aria-label={t.card.shared} />
      )}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 flex flex-col justify-end rounded-md bg-gradient-to-t from-black/90 via-black/55 to-transparent p-1.5 transition-opacity duration-200 ease-[var(--ease-out)] sm:p-2",
          open ? "opacity-100" : "opacity-0 group-hover:opacity-100",
        )}
      >
        <span className="line-clamp-3 text-[10.5px] leading-tight font-medium text-paper sm:text-[11.5px]">{film.title}</span>
        <span className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-[10px] text-paper/70 tabular-nums sm:text-[10.5px]">
          {film.year}
          <FilmRating film={film} className="text-amber" />
        </span>
      </div>
    </div>
  );
}
