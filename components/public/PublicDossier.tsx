"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import { computeCompatibility } from "@/lib/compatibility";
import { useDossier } from "@/lib/dossier";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import type { Film, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AuteursCell, DoubleFeatureCell, FavoritesCell, HotTakeCell, NameBlock, OverlapCell } from "../discover/Dossier";
import { FilmButton } from "../dossier/FilmButton";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { buttonClass, FilmTitle, Logo, Mono, Stars } from "../ui/primitives";

export function PublicDossierRoute() {
  const { username } = useParams<{ username: string }>();
  return <PublicDossier handle={decodeURIComponent(username ?? "")} />;
}

/** Seeds by username or id (`/u/defnefilms`, `/u/defne`), or your own profile by username. */
function useDossierProfile(handle: string): { person: Profile | null; self: boolean } {
  const { candidates, profile } = useStore();
  return useMemo(() => {
    const h = handle.replace(/^@/, "").toLowerCase();
    if (profile && profile.username.toLowerCase() === h) return { person: profile, self: true };
    const seed = candidates.find((c) => c.username.toLowerCase() === h || c.id.toLowerCase() === h);
    return { person: seed ?? null, self: false };
  }, [handle, candidates, profile]);
}

/**
 * CINEPHILE TASTE DOSSIER: a read-only, shareable page in the Discover
 * dossier's grammar, with a call to action that depends on who's looking:
 * build your Four (visitor), see full compatibility (member), edit (you).
 */
export function PublicDossier({ handle }: { handle: string }) {
  const { t } = useI18n();
  const { profile: me } = useStore();
  const { openPerson } = useDossier();
  const { person, self } = useDossierProfile(handle);
  const compat = useMemo(() => (me && person && !self ? computeCompatibility(me, person) : null), [me, person, self]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="grid h-16 grid-cols-[auto_1fr_auto] items-center border-b border-line px-2.5 min-[360px]:px-4 sm:h-[72px] sm:px-5">
        <Link href="/" className="press hit" aria-label="Meetboxd">
          <Logo className="text-[1.6rem] min-[360px]:text-[1.9rem] sm:text-[2.3rem]" />
        </Link>
        <p className="mono hidden justify-self-center truncate px-4 text-[12px] md:block">
          {t.publicDossier.eyebrow}
          {person && ` · @${person.username}`}
        </p>
        <div className="col-start-3 flex items-center gap-1.5 min-[360px]:gap-3 sm:gap-5">
          <LanguageToggle />
          <Link href={me ? "/discover" : "/onboarding"} className="press display grid h-11 place-items-center bg-paper px-2.5 text-[1.2rem] whitespace-nowrap min-[360px]:px-3 text-ink hover:bg-white sm:px-5 sm:text-[1.35rem]">
            {me ? t.landing.continue : t.landing.enter}
          </Link>
        </div>
      </header>

      {!person ? (
        <div className="flex flex-1 flex-col justify-end gap-4 p-5 sm:p-10">
          <Mono>404 / @{handle}</Mono>
          <h1 className="display text-[4.5rem] text-paper sm:text-[8rem]">{t.publicDossier.notFoundTitle}</h1>
          <p className="max-w-md text-[15px] text-mist">{t.publicDossier.notFound(handle)}</p>
          <Link href="/" className={buttonClass("accent", "lg", "self-start")}>
            Meetboxd →
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 flex-1 border-b border-line lg:grid-cols-2">
            {/* Person */}
            <div className="flex flex-col lg:border-r lg:border-line">
              <div className="relative aspect-[4/5] sm:aspect-[16/11] lg:aspect-auto lg:min-h-[560px] lg:flex-1">
                <Portrait person={person} ratio={1.1} position="50% 26%" sizes="(min-width: 1024px) 50vw, 100vw" preload />
                {self && <span className="absolute top-4 left-4 bg-cobalt px-2.5 py-1.5 font-mono text-[11px] tracking-[0.06em] text-white uppercase">{t.publicDossier.yours}</span>}
              </div>
              <NameBlock profile={person} compat={compat} />
            </div>

            {/* Taste */}
            <div className="border-t border-line lg:border-t-0">
              <FavoritesCell profile={person} compat={compat} className="border-b border-line" preload />
              <div className="grid grid-cols-1 border-b border-line md:grid-cols-2">
                <HotTakeCell profile={person} className="border-b border-line md:border-r md:border-b-0" />
                {compat ? <OverlapCell compat={compat} /> : <AuteursCell profile={person} compat={null} />}
              </div>
              <div className="grid grid-cols-1 border-b border-line md:grid-cols-2">
                {compat ? <AuteursCell profile={person} compat={compat} className="border-b border-line md:border-r md:border-b-0" /> : <LastWatchedCell person={person} className="border-b border-line md:border-r md:border-b-0" />}
                <DoubleFeatureCell profile={person} />
              </div>
              {person.topFive?.length ? (
                <FilmRow label={t.publicDossier.topFive} films={person.topFive} className="border-b border-line" />
              ) : null}
              {person.watchlist?.length ? <FilmRow label={t.publicDossier.watchlist} films={person.watchlist} /> : null}
            </div>
          </div>

          {/* Call to action: two cells */}
          <div className="grid grid-cols-1 border-b border-line sm:grid-cols-[1fr_auto]">
            {person.letterboxd ? (
              <a
                href={`https://letterboxd.com/${encodeURIComponent(person.letterboxd)}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="cell-btn flex h-16 items-center px-4 font-mono text-[12px] tracking-[0.06em] text-paper uppercase hover:bg-card sm:px-5"
              >
                <span>
                  {t.publicDossier.letterboxd} · letterboxd.com/{person.letterboxd} ↗
                </span>
              </a>
            ) : (
              <span className="hidden sm:block" />
            )}
            {self ? (
              <CtaLink href="/profile">{t.publicDossier.ctaEdit}</CtaLink>
            ) : me ? (
              <button type="button" onClick={() => openPerson(person.id)} className="cell-btn flex h-16 items-center justify-center border-t border-line bg-cobalt px-6 text-white hover:bg-cobalt-hover sm:border-t-0 sm:border-l">
                <span className="display text-center text-[1.5rem] sm:text-[1.7rem] sm:whitespace-nowrap">
                  {t.publicDossier.ctaCompat} <span aria-hidden>→</span>
                </span>
              </button>
            ) : (
              <CtaLink href="/onboarding">{t.publicDossier.ctaBuild}</CtaLink>
            )}
          </div>
        </>
      )}

      <Disclaimer className="px-4 py-6 sm:px-5" withSources />
    </div>
  );
}

function CtaLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="cell-btn flex min-h-16 items-center justify-center border-t border-line bg-cobalt px-4 py-3 sm:px-6 text-white hover:bg-cobalt-hover sm:border-t-0 sm:border-l">
      <span className="display text-center text-[1.4rem] sm:text-[1.7rem] sm:whitespace-nowrap">
        {children} <span aria-hidden>→</span>
      </span>
    </Link>
  );
}

function FilmRow({ label, films, className }: { label: string; films: Film[]; className?: string }) {
  return (
    <section className={cn("px-4 py-4 sm:px-5", className)}>
      <Mono as="h3" className="text-[12px] sm:text-[13px]">
        {label}
      </Mono>
      <ul className="mt-3 grid grid-cols-5 gap-2.5 sm:grid-cols-8">
        {films.map((f) => (
          <li key={f.id}>
            <FilmButton film={f}>
              <Poster film={f} sizes="110px" />
            </FilmButton>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LastWatchedCell({ person, className }: { person: Profile; className?: string }) {
  const { t } = useI18n();
  if (!person.lastWatched) return <div className={className} />;
  const { film, rating } = person.lastWatched;
  return (
    <section className={cn("px-4 py-4 sm:px-5", className)}>
      <Mono as="h3" className="text-[12px] sm:text-[13px]">
        {t.publicDossier.lastWatched}
      </Mono>
      <FilmButton film={film} className="mt-3 flex gap-4">
        <Poster film={film} className="w-20 sm:w-24" sizes="96px" />
        <span className="min-w-0">
          <span className="display block text-[1.9rem] text-paper">
            <FilmTitle film={film} />
          </span>
          <Stars rating={rating} className="mt-1 text-[18px]" />
        </span>
      </FilmButton>
    </section>
  );
}
