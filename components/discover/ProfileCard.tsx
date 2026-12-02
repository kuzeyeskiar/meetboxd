"use client";

import { useRef, useState } from "react";
import { genreLabel } from "@/data/taxonomy";
import type { Compatibility } from "@/lib/compatibility";
import { describeHighlight } from "@/lib/highlights";
import { useI18n } from "@/lib/i18n";
import type { Film, Profile } from "@/lib/types";
import { cn, lt } from "@/lib/utils";
import { IconChevronDown, IconQuote, IconTicket } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { Avatar, ModeBadge, ScoreRing, Stars, Tag } from "../ui/primitives";

/**
 * The visual body of a cinephile card — used by the swipe deck, the onboarding
 * preview and the profile page.
 */
export function ProfileCard({
  profile,
  compat,
  onMore,
  className,
}: {
  profile: Profile;
  compat?: Compatibility | null;
  onMore?: () => void;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const top = compat?.highlights[0];
  const summary = top ? describeHighlight(top, t, locale) : compat ? t.card.noCommon : lt(profile.bio, locale);
  const hotTake = lt(profile.hotTake, locale);

  return (
    <div className={cn("card-body relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-line bg-card", className)} style={{ boxShadow: "var(--shadow-card)" }}>
      {/* Ambient wash from their accent colour */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-48 opacity-60"
        style={{ background: `radial-gradient(90% 100% at 0% 0%, ${profile.accent}33, transparent 70%)` }}
        aria-hidden
      />

      <div className="relative flex min-h-0 flex-1 flex-col gap-4 p-5 sm:p-6">
        {/* Identity */}
        <header className="flex items-start gap-3.5">
          <Avatar profile={profile} size={48} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-serif text-[1.85rem] leading-[1.05] text-paper">
              {profile.displayName}
              <span className="ml-2 font-sans text-lg font-light text-mist tabular-nums">{profile.age}</span>
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-mist">
              <ModeBadge mode={profile.mode} />
              <span className="truncate">{profile.city}</span>
            </div>
          </div>
          {compat && <ScoreRing score={compat.score} size={58} label={t.card.compat} />}
        </header>

        {compat !== undefined && (
          <p className="-mt-1 line-clamp-2 text-[13.5px] leading-snug text-paper/85">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 -translate-y-0.5 rounded-full bg-green align-middle" />
            {summary}
          </p>
        )}

        {/* Four Favorites */}
        <section>
          <h3 className="eyebrow mb-2">{t.card.fourFavorites}</h3>
          <div className="grid grid-cols-4 gap-2">
            {profile.favorites.map((f) => (
              <PosterTile key={f.id} film={f} shared={compat?.shared.favorites.some((s) => s.id === f.id || (s.title === f.title && s.year === f.year))} />
            ))}
          </div>
        </section>

        {/* Directors */}
        {profile.directors.length > 0 && (
          <section className="hide-h-600">
            <h3 className="eyebrow mb-1.5">{t.card.directors}</h3>
            <p className="truncate font-serif text-[1.15rem] italic text-paper/90">{profile.directors.join(" · ")}</p>
          </section>
        )}

        {/* Genres */}
        <div className="hide-h-650 flex flex-wrap gap-1.5">
          {profile.genres.slice(0, 5).map((g) => (
            <Tag key={g} className={compat?.shared.genres.includes(g) ? "border-green/40 text-green" : ""}>
              {genreLabel(g, locale)}
            </Tag>
          ))}
        </div>

        {/* Hot take */}
        {hotTake && (
          <figure className="hide-h-470 relative rounded-2xl border border-line bg-ink-2/70 px-4 py-3.5">
            <IconQuote size={18} className="absolute -top-2.5 left-3.5 text-orange" />
            <figcaption className="eyebrow mb-1 text-orange/90!">{t.card.hotTake}</figcaption>
            <blockquote className="line-clamp-3 font-serif text-[1.08rem] leading-snug text-paper">{hotTake}</blockquote>
          </figure>
        )}

        {/* Last watched + Double Feature */}
        <div className="hide-h-540 grid grid-cols-2 gap-2.5">
          {profile.lastWatched && (
            <div className="min-w-0 rounded-xl border border-line px-3 py-2.5">
              <div className="eyebrow mb-1 text-[10px]!">{t.card.lastWatched}</div>
              <div className="truncate text-[13px] font-medium text-paper">{profile.lastWatched.film.title}</div>
              <Stars rating={profile.lastWatched.rating} className="text-[13px]" />
            </div>
          )}
          {profile.doubleFeature && (
            <div className="min-w-0 rounded-xl border border-blue/25 bg-blue/[0.04] px-3 py-2.5">
              <div className="eyebrow mb-1 flex items-center gap-1 text-[10px]! text-blue!">
                <IconTicket size={12} /> {t.card.doubleFeature}
              </div>
              <div className="truncate text-[13px] font-medium text-paper">{profile.doubleFeature.film.title}</div>
              <div className="truncate text-[12px] text-mist tabular-nums">
                {profile.doubleFeature.film.year}
                {profile.doubleFeature.film.director && ` · ${profile.doubleFeature.film.director}`}
              </div>
            </div>
          )}
        </div>

        {onMore && (
          <button
            type="button"
            onClick={onMore}
            className="mt-auto flex items-center justify-center gap-1.5 self-center rounded-full px-3 py-1 text-[12px] font-medium tracking-wide text-mist transition-colors hover:text-paper"
          >
            {t.card.more} <IconChevronDown size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

/** Poster with hover (desktop) / tap (touch) caption: title, year, director. */
export function PosterTile({ film, shared, className }: { film: Film; shared?: boolean; className?: string }) {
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
        setOpen((o) => !o);
      }}
      onMouseLeave={() => setOpen(false)}
    >
      <Poster film={film} rounded="rounded-lg" />
      {shared && <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-green ring-2 ring-card" aria-hidden />}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 flex flex-col justify-end rounded-lg bg-gradient-to-t from-black/95 via-black/70 to-black/10 p-1.5 transition-opacity duration-200 sm:p-2",
          open ? "opacity-100" : "opacity-0 group-hover:opacity-100",
        )}
      >
        <span className="line-clamp-3 text-[10.5px] leading-tight font-semibold text-paper sm:text-[11.5px]">{film.title}</span>
        <span className="mt-0.5 text-[9.5px] text-mist tabular-nums sm:text-[10.5px]">{film.year}</span>
        {film.director && <span className="line-clamp-2 text-[9.5px] leading-tight text-mist sm:text-[10.5px]">{t.common.dir} {film.director}</span>}
      </div>
    </div>
  );
}
