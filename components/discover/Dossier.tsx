"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { eraLabel, genreLabel } from "@/data/taxonomy";
import { directorProfile } from "@/lib/cinema/catalog";
import type { Compatibility } from "@/lib/compatibility";
import { useMediaQuery } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { portraitLoader } from "@/lib/images";
import type { Profile } from "@/lib/types";
import { cityLabel, personLang } from "@/lib/locale-text";
import { cn, filmKey, lt } from "@/lib/utils";
import { AuteurButton, FilmButton } from "../dossier/FilmButton";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { captionLang, filmCaption, FilmTitle, MatchBlock, Mono, modeText } from "../ui/primitives";

/** Two-digit index, the dossier's numbering style: 01, 02 … */
export const pad2 = (n: number) => String(n).padStart(2, "0");

// ---------------------------------------------------------------------------
// Identity

export function NameBlock({ profile, compat, className }: { profile: Profile; compat: Compatibility | null; className?: string }) {
  const { t, locale } = useI18n();
  return (
    <div className={cn("flex items-center gap-4 border-t border-line px-4 py-4 sm:px-5", className)}>
      <div className="min-w-0 flex-1">
        <h2 lang={personLang(profile.displayName)} className="display line-clamp-2 text-[2.15rem] break-words text-paper sm:line-clamp-1 sm:text-[clamp(2.6rem,3.7vw,3.9rem)]" title={`${profile.displayName}, ${profile.age}`}>
          {profile.displayName}, <span className="tabular-nums">{profile.age}</span>
        </h2>
        <p className="mono mt-1.5 truncate text-[12px] sm:text-[13px]">
          {cityLabel(profile.city, locale)} · {modeText(profile.mode, t)}
        </p>
      </div>
      {compat && (
        <>
          <span className="hidden sm:block">
            <MatchBlock score={compat.score} size="lg" />
          </span>
          <span className="sm:hidden">
            <MatchBlock score={compat.score} size="md" />
          </span>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Taste cells

function Cell({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 px-4 py-4 sm:px-5", className)}>
      <Mono as="h3" className="text-[12px] sm:text-[13px]">
        {label}
      </Mono>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function FavoritesCell({ profile, compat, className, preload = false }: { profile: Profile; compat: Compatibility | null; className?: string; preload?: boolean }) {
  const { t } = useI18n();
  const shared = new Set(compat?.shared.favorites.map(filmKey) ?? []);
  const label = compat ? `${t.card.fourFavorites} // ${t.discover.inCommon(pad2(shared.size))}` : t.card.fourFavorites;
  return (
    <Cell label={label} className={className}>
      <ul className="grid grid-cols-4 gap-2.5 sm:gap-4">
        {profile.favorites.slice(0, 4).map((f) => (
          <li key={f.id} className="min-w-0">
            <FilmButton film={f} className="relative">
              <Poster film={f} sizes="(min-width: 1024px) 12vw, 23vw" preload={preload} />
              {shared.has(filmKey(f)) && (
                <span className="absolute top-1.5 left-1.5 bg-cobalt px-1.5 py-1 font-mono text-[9px] leading-none tracking-[0.06em] text-white uppercase sm:top-2 sm:left-2 sm:px-2 sm:text-[11px]">
                  {t.card.sharedTag}
                </span>
              )}
            </FilmButton>
            <p lang={captionLang(f)} className="mono mt-2 line-clamp-2 text-[9.5px] tracking-[0.03em] sm:text-[11.5px]" title={`${f.title} (${f.year})`}>
              {filmCaption(f)}
            </p>
          </li>
        ))}
      </ul>
    </Cell>
  );
}

export function HotTakeCell({ profile, className, clamp = "line-clamp-5" }: { profile: Profile; className?: string; clamp?: string }) {
  const { t, locale } = useI18n();
  const hotTake = lt(profile.hotTake, locale);
  if (!hotTake) return null;
  return (
    <Cell label={t.card.hotTake} className={className}>
      <blockquote className={cn("text-[1.3rem] leading-[1.3] tracking-[-0.005em] text-paper sm:text-[1.45rem]", clamp)}>“{hotTake}”</blockquote>
    </Cell>
  );
}

export function OverlapCell({ compat, className }: { compat: Compatibility; className?: string }) {
  const { t, locale } = useI18n();
  const both = compat.shared.watchlist;
  const pct = (v: number) => Math.round(v * 100);
  const eras = compat.shared.eras.slice(0, 2).map((e) => eraLabel(e, locale));
  const genres = compat.shared.genres.slice(0, 2).map((g) => genreLabel(g, locale));
  const bars: { key: string; label: string; detail?: string; value: number }[] = [
    { key: "directors", label: t.detail.dimensions.directors, value: pct(compat.breakdown.directors) },
    // Era names keep their case ("2000s", "'80s & '90s"), as on the plate.
    { key: "eras", label: t.detail.dimensions.eras, detail: eras.join(" & ") || undefined, value: pct(compat.breakdown.eras) },
    { key: "genres", label: t.detail.dimensions.genres, detail: genres.join(" & ").toUpperCase() || undefined, value: pct(compat.breakdown.genres) },
  ];
  const top = Math.max(...bars.map((b) => b.value));
  return (
    <Cell label={`${t.discover.tasteOverlap} // ${t.common.percent(compat.score)}`} className={className}>
      <dl className="flex flex-col gap-3">
        {bars.map((b) => (
          <div key={b.key}>
            <dt className="truncate font-mono text-[11px] tracking-[0.05em] text-paper/85 tabular-nums sm:text-[12px]">
              <span className="uppercase">{b.label}</span>
              {b.detail && ` · ${b.detail}`} ({t.common.percent(b.value)})
            </dt>
            <dd className="mt-1.5 h-2 bg-line">
              <span
                className={cn("block h-full origin-left transition-transform duration-500 ease-[var(--ease-out)]", b.value === top ? "bg-cobalt" : "bg-paper")}
                style={{ transform: `scaleX(${b.value / 100})` }}
              />
            </dd>
          </div>
        ))}
      </dl>
      {both.length > 0 && (
        <p className="mt-3.5 flex items-start gap-2 font-mono text-[11px] leading-snug tracking-[0.05em] text-paper uppercase sm:text-[12px]">
          <span className="mt-[3px] h-2 w-2 shrink-0 bg-cobalt" aria-hidden />
          <span className="min-w-0">
            {t.discover.bothWant}
            {" // "}
            {both.slice(0, 2).map((f, i) => (
              <span key={f.id}>
                {i > 0 && ", "}
                <FilmTitle film={f} />
              </span>
            ))}
            {both.length > 2 && ` +${both.length - 2}`}
          </span>
        </p>
      )}
    </Cell>
  );
}

/** Their three auteurs, shared ones first and tagged, like the posters. */
export function AuteursCell({ profile, compat, className }: { profile: Profile; compat: Compatibility | null; className?: string }) {
  const { t } = useI18n();
  const shared = new Set(compat?.shared.directors ?? []);
  const names = [...profile.directors].sort((a, b) => Number(shared.has(b)) - Number(shared.has(a))).slice(0, 3);
  const label = compat ? `${t.discover.auteurs} // ${t.discover.sharedCount(pad2(shared.size))}` : t.discover.theirAuteurs;
  return (
    <Cell label={label} className={className}>
      <ul className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {names.map((name) => (
          <li key={name} className="min-w-0">
            <AuteurButton name={name}>
              <DirectorTile name={name} shared={shared.has(name)} />
            </AuteurButton>
          </li>
        ))}
      </ul>
    </Cell>
  );
}

/** Square grayscale portrait + name in two mono lines. No photo → name only (never initials). */
export function DirectorTile({ name, shared = false }: { name: string; shared?: boolean }) {
  const { t } = useI18n();
  const d = directorProfile(name);
  return (
    <figure>
      <div className="relative aspect-square overflow-hidden bg-card-2">
        {d?.photo && <Image src={d.photo} alt={name} loader={portraitLoader} fill sizes="(min-width: 1024px) 9vw, 28vw" className="object-cover object-top grayscale" />}
        {shared && (
          <span className="absolute top-1.5 left-1.5 bg-cobalt px-1.5 py-1 font-mono text-[9px] leading-none tracking-[0.06em] text-white uppercase sm:text-[10px]">
            {t.card.sharedTag}
          </span>
        )}
        <span className="pointer-events-none absolute inset-0 media-edge" aria-hidden />
      </div>
      <figcaption lang={personLang(name)} className="mt-2 font-mono text-[11px] leading-[1.25] tracking-[0.05em] text-paper/85 uppercase sm:text-[12px]">{name}</figcaption>
    </figure>
  );
}

export function DoubleFeatureCell({ profile, className }: { profile: Profile; className?: string }) {
  const { t, locale } = useI18n();
  const pick = profile.doubleFeature;
  if (!pick) return null;
  const note = lt(pick.note, locale);
  return (
    <Cell label={t.discover.doubleFeatureInvite} className={className}>
      <FilmButton film={pick.film} className="flex gap-4">
        <Poster film={pick.film} className="w-20 sm:w-24" sizes="96px" />
        <div className="min-w-0">
          <p className="display text-[1.9rem] text-paper">
            <FilmTitle film={pick.film} /> <span className="tabular-nums">({pick.film.year})</span>
          </p>
          {note && <p className="mt-2 text-[15px] leading-snug text-paper/85">“{note}”</p>}
        </div>
      </FilmButton>
    </Cell>
  );
}

// ---------------------------------------------------------------------------
// The full dossier (Discover)

/**
 * Desktop: full-viewport two-column dossier (person | taste). Mobile: one
 * scrolling column. `actionSpace` reserves room for the fixed action bar.
 */
export function Dossier({ profile, compat, stamps, preload = false }: { profile: Profile; compat: Compatibility | null; stamps?: ReactNode; preload?: boolean }) {
  // Crop the portrait at the CDN to the slot's shape, so it is never upscaled.
  const lg = useMediaQuery("(min-width: 1024px)");
  const sm = useMediaQuery("(min-width: 640px)");
  const ratio = lg ? 0.8 : sm ? 0.69 : 1.25;
  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-ink lg:grid lg:grid-cols-2 lg:overflow-hidden">
      {/* Person */}
      <div className="flex flex-col lg:min-h-0 lg:border-r lg:border-line lg:pb-24">
        <div className="relative aspect-[4/5] sm:aspect-[16/11] lg:aspect-auto lg:min-h-0 lg:flex-1">
          <Portrait person={profile} ratio={ratio} position="50% 26%" sizes="(min-width: 1024px) 50vw, 100vw" preload={preload} />
          {stamps}
        </div>
        <NameBlock profile={profile} compat={compat} />
      </div>

      {/* Taste */}
      <div className="border-t border-line lg:grid lg:min-h-0 lg:grid-rows-[auto_1fr_1fr] lg:overflow-y-auto lg:border-t-0">
        <FavoritesCell profile={profile} compat={compat} className="border-b border-line lg:pb-5" preload={preload} />
        <div className="grid grid-cols-1 border-b border-line md:grid-cols-2">
          <HotTakeCell profile={profile} className="border-b border-line md:border-r md:border-b-0" />
          {compat ? <OverlapCell compat={compat} /> : <AuteursCell profile={profile} compat={compat} />}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2">
          {compat ? <AuteursCell profile={profile} compat={compat} className="border-b border-line md:border-r md:border-b-0" /> : <div className="hidden md:block md:border-r md:border-line" />}
          <DoubleFeatureCell profile={profile} />
        </div>
        {/* room for the fixed action bar on small screens */}
        <div className="h-16 lg:hidden" aria-hidden />
      </div>
    </div>
  );
}
