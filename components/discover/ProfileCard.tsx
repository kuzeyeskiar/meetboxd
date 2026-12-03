"use client";

import type { Compatibility } from "@/lib/compatibility";
import { useI18n } from "@/lib/i18n";
import type { Film, Profile } from "@/lib/types";
import { cn, filmKey, lt } from "@/lib/utils";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { FilmCaption, Mono } from "../ui/primitives";
import { NameBlock } from "./Dossier";

/**
 * Compact dossier card: onboarding preview and the profile page. Same grammar
 * as the Discover dossier, stacked into one 1px-ruled column.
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
  preload?: boolean;
}) {
  const { t, locale } = useI18n();
  const hotTake = lt(profile.hotTake, locale);
  const shared = new Set(compat?.shared.favorites.map(filmKey) ?? []);

  return (
    <article className={cn("card-body flex h-full flex-col overflow-hidden border border-line bg-ink", className)}>
      <div className="relative min-h-[34%] flex-1">
        <Portrait person={profile} ratio={0.95} position="50% 26%" sizes="(min-width: 1024px) 420px, 100vw" preload={preload} />
      </div>
      <NameBlock profile={profile} compat={compat ?? null} className="[&_h2]:text-[2.4rem] [&_h2]:sm:text-[2.6rem]" />

      <section className="shrink-0 border-t border-line px-4 py-3.5 sm:px-5" aria-label={t.card.fourFavorites}>
        <Mono as="h3">{t.card.fourFavorites}</Mono>
        <ul className="mt-2.5 grid grid-cols-4 gap-2">
          {profile.favorites.slice(0, 4).map((f) => (
            <li key={f.id} className="min-w-0">
              <PosterTile film={f} shared={shared.has(filmKey(f))} sizes="(min-width: 1024px) 96px, 22vw" compact />
            </li>
          ))}
        </ul>
      </section>

      {hotTake && (
        <section className="hide-h-560 shrink-0 border-t border-line px-4 py-3.5 sm:px-5">
          <Mono as="h3">{t.card.hotTake}</Mono>
          <blockquote className="mt-2 line-clamp-2 text-[15px] leading-snug text-paper">“{hotTake}”</blockquote>
        </section>
      )}

      {onMore && (
        <button
          type="button"
          onClick={onMore}
          className="cell-btn flex h-12 shrink-0 items-center justify-center border-t border-line font-mono text-[12px] tracking-[0.08em] text-paper uppercase hover:bg-card"
        >
          <span>[ {t.card.more} ]</span>
        </button>
      )}
    </article>
  );
}

/** Poster + `DIRECTOR · YEAR` caption, with a cobalt SHARED tag when it's in your Four too. */
export function PosterTile({
  film,
  shared,
  className,
  sizes = "(min-width: 768px) 125px, 23vw",
  compact = false,
}: {
  film: Film;
  shared?: boolean;
  className?: string;
  sizes?: string;
  compact?: boolean;
}) {
  const { t } = useI18n();
  return (
    <figure className={cn("min-w-0", className)} title={`${film.title} (${film.year})`}>
      <div className="relative">
        <Poster film={film} sizes={sizes} />
        {shared && (
          <span className="absolute top-1 left-1 bg-cobalt px-1.5 py-0.5 font-mono text-[9px] leading-none tracking-[0.06em] text-white uppercase">{t.card.sharedTag}</span>
        )}
      </div>
      {!compact && <figcaption className="mono mt-2 truncate text-[10.5px]"><FilmCaption film={film} /></figcaption>}
    </figure>
  );
}
