"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { FILMS } from "@/data/films";
import { genreLabel } from "@/data/taxonomy";
import { filmsBy, whoLoves, type FilmRelation } from "@/lib/archive";
import { directorProfile } from "@/lib/cinema/catalog";
import { catalogMatch } from "@/lib/cinema/catalog";
import { useDossier } from "@/lib/dossier";
import { useI18n } from "@/lib/i18n";
import { altTitle, countryLabel, personLang } from "@/lib/locale-text";
import { useStore } from "@/lib/store";
import type { Film } from "@/lib/types";
import { cn, filmKey } from "@/lib/utils";
import { Headshot } from "../ui/Portrait";
import { Poster, Still } from "../ui/Poster";
import { FilmRating, FilmTitle, Mono, PersonName, Tag } from "../ui/primitives";
import { DirectorFace } from "./DirectorFace";
import { FilmButton } from "./FilmButton";

const pad2 = (n: number) => String(n).padStart(2, "0");

/** FILM DOSSIER: still, poster, credits, who loves it, and what you can do with it. */
export function FilmDossier({ film: given }: { film: Film }) {
  const { t, locale } = useI18n();
  const { candidates, profile, compat } = useStore();
  const { openAuteur, openPerson } = useDossier();
  // A live result that is also a catalog film gets the catalog's richer record (director, genres, still).
  const film = useMemo(() => {
    const local = catalogMatch(given);
    return local ? { ...local, ...given, director: given.director || local.director, genres: given.genres.length ? given.genres : local.genres, still: given.still ?? local.still, originalTitle: given.originalTitle ?? local.originalTitle } : given;
  }, [given]);
  const lovers = useMemo(() => whoLoves(film, candidates), [film, candidates]);
  const more = useMemo(() => (film.director ? filmsBy(film.director, FILMS).filter((f) => filmKey(f) !== filmKey(film)).slice(0, 8) : []), [film]);
  const alt = altTitle(film, locale);
  const director = film.director ? directorProfile(film.director) : null;
  const inMyFour = profile?.favorites.some((f) => filmKey(f) === filmKey(film));
  const meta = [film.year, film.runtime ? t.common.minutes(film.runtime) : null].filter(Boolean).join(" · ");

  return (
    <article>
      {film.still && <Still film={film} sizes="(min-width: 768px) 600px, 100vw" className="w-full" />}

      <header className={cn("flex gap-4 px-4 py-5 sm:gap-5 sm:px-5", film.still && "border-t border-line")}>
        <Poster film={film} className="w-28 sm:w-36" sizes="144px" preload />
        <div className="flex min-w-0 flex-1 flex-col">
          <Mono className="text-[11px]">{t.film.dossier}</Mono>
          <h2 className="display mt-2 text-[2.4rem] break-words text-paper sm:text-[3rem]">
            <FilmTitle film={film} />
          </h2>
          {alt && (
            <p className="mono mt-1.5 text-[12px] normal-case" lang={locale === "tr" ? "en" : "tr"}>
              {alt}
            </p>
          )}
          <p className="mono mt-2 text-[12px]">
            {meta}
            {film.country && (
              <>
                {" · "}
                <span lang={film.country === "Türkiye" ? "tr" : undefined}>{countryLabel(film.country, locale)}</span>
              </>
            )}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
            {film.imdbRating || film.tmdbRating ? (
              <span className="inline-flex h-7 items-center bg-cobalt px-2 font-mono text-[11px] tracking-[0.06em] text-white uppercase tabular-nums">
                <FilmRating film={film} />
              </span>
            ) : null}
            {inMyFour && <Tag highlight>{t.film.inYourFour}</Tag>}
            {film.genres.map((g) => (
              <Tag key={g}>{genreLabel(g, locale)}</Tag>
            ))}
          </div>
        </div>
      </header>

      {profile && <FilmActions film={film} />}

      <Section index="01" label={t.film.directedBy}>
        {film.director ? (
          <button type="button" onClick={() => openAuteur(film.director.split(/\s*&\s*/)[0]!)} className="cell-btn -mx-1 flex w-[calc(100%+0.5rem)] items-center gap-4 p-1 text-left hover:bg-card">
            <DirectorFace name={film.director.split(/\s*&\s*/)[0]!} size={56} />
            <span className="min-w-0 flex-1">
              <span className="display block text-[1.8rem] text-paper">
                <PersonName name={film.director} />
              </span>
              {director?.knownFor[0] && (
                <span lang="en" className="mono mt-1 block truncate text-[11px]">
                  {director.knownFor.slice(0, 2).join(" · ")}
                </span>
              )}
            </span>
            <span className="shrink-0 font-mono text-[11px] tracking-[0.06em] text-paper uppercase">[ {t.film.auteurDossier} → ]</span>
          </button>
        ) : (
          <p className="text-[14px] text-mist">{t.film.unknownDirector}</p>
        )}
      </Section>

      <Section index="02" label={`${t.film.whoLoves} // ${pad2(lovers.length)}`}>
        {lovers.length ? (
          <ul className="-mx-4 sm:-mx-5">
            {lovers.map(({ profile: p, relations }) => {
              const c = compat(p.id);
              return (
                <li key={p.id} className="border-t border-line first:border-t-0">
                  <button type="button" onClick={() => openPerson(p.id)} className="cell-btn flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-card sm:px-5">
                    <Headshot person={p} size={48} />
                    <span className="min-w-0 flex-1">
                      <span lang={personLang(p.displayName)} className="block truncate font-mono text-[13px] tracking-[0.04em] text-paper uppercase">
                        {p.displayName}, {p.age}
                      </span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        {relations.map((r) => (
                          <RelationTag key={r} relation={r} />
                        ))}
                      </span>
                    </span>
                    {c && <span className="shrink-0 bg-cobalt px-2 py-1 font-mono text-[11px] text-white tabular-nums">{t.common.percent(c.score)}</span>}
                    <span className="hidden shrink-0 font-mono text-[11px] tracking-[0.06em] text-paper uppercase sm:inline">[ {t.film.viewDossier} → ]</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[14px] leading-relaxed text-mist">{t.film.nobody}</p>
        )}
      </Section>

      {more.length > 0 && (
        <Section index="03" label={t.film.moreBy(film.director)}>
          <ul className="grid grid-cols-4 gap-2.5">
            {more.map((f) => (
              <li key={f.id}>
                <FilmButton film={f}>
                  <Poster film={f} sizes="120px" />
                  <span className="mono mt-1.5 block text-[10px] tabular-nums">{f.year}</span>
                </FilmButton>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {film.imdbId && (
        <div className="border-t border-line px-4 py-4 sm:px-5">
          <a href={`https://www.imdb.com/title/${film.imdbId}/`} target="_blank" rel="noopener noreferrer" className="font-mono text-[12px] tracking-[0.06em] text-paper uppercase underline-offset-4 hover:underline">
            {t.film.imdb} · {film.imdbId} ↗
          </a>
        </div>
      )}
    </article>
  );
}

function RelationTag({ relation }: { relation: FilmRelation }) {
  const { t } = useI18n();
  const strong = relation === "favorite" || relation === "doubleFeature";
  return (
    <span className={cn("inline-flex h-5 items-center px-1.5 font-mono text-[9.5px] tracking-[0.06em] uppercase", strong ? "bg-cobalt text-white" : "border border-line text-mist")}>
      {t.film.relations[relation]}
    </span>
  );
}

/** `[ + WATCHLIST ]  [ ★ DOUBLE FEATURE ]  [ SEND TO MATCH → ]` */
function FilmActions({ film }: { film: Film }) {
  const { t } = useI18n();
  const router = useRouter();
  const { profile, matches, profileById, toggleWatchlist, setDoubleFeature, sendFilm } = useStore();
  const { close } = useDossier();
  const [picking, setPicking] = useState(false);
  if (!profile) return null;
  const onWatchlist = Boolean(profile.watchlist?.some((f) => filmKey(f) === filmKey(film)));
  const isPick = profile.doubleFeature ? filmKey(profile.doubleFeature.film) === filmKey(film) : false;
  const people = matches.map((m) => ({ match: m, person: profileById(m.profileId) })).filter((x) => x.person);

  return (
    <>
      <div className="grid grid-cols-3 border-t border-line">
        <ActionCell active={onWatchlist} onClick={() => void toggleWatchlist(film)}>
          {onWatchlist ? t.film.inWatchlist : t.film.addWatchlist}
        </ActionCell>
        <ActionCell active={isPick} onClick={() => !isPick && void setDoubleFeature(film)} className="border-l border-line">
          {isPick ? t.film.isDoubleFeature : `★ ${t.film.setDoubleFeature}`}
        </ActionCell>
        <button
          type="button"
          onClick={() => setPicking((v) => !v)}
          aria-expanded={picking}
          className="cell-btn flex min-h-14 items-center justify-center bg-cobalt px-2 text-center text-white hover:bg-cobalt-hover"
        >
          <span className="font-mono text-[10.5px] leading-tight tracking-[0.06em] uppercase sm:text-[12px]">
            {t.film.sendToMatch} <span aria-hidden>{picking ? "↑" : "→"}</span>
          </span>
        </button>
      </div>
      {picking && (
        <div className="border-t border-line">
          {people.length ? (
            <ul>
              {people.map(({ match, person }) => (
                <li key={match.id} className="border-t border-line first:border-t-0">
                  <button
                    type="button"
                    onClick={() => {
                      sendFilm(match.id, film);
                      close();
                      router.push(`/matches/${match.id}`);
                    }}
                    className="cell-btn flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-card sm:px-5"
                  >
                    <Headshot person={person!} size={36} />
                    <span lang={personLang(person!.displayName)} className="min-w-0 flex-1 truncate font-mono text-[12px] tracking-[0.04em] text-paper uppercase">
                      {person!.displayName}
                    </span>
                    <span className="font-mono text-[11px] tracking-[0.06em] text-paper uppercase">[ {t.chat.send} → ]</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-[14px] text-mist sm:px-5">{t.film.noMatches}</p>
          )}
        </div>
      )}
    </>
  );
}

function ActionCell({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn("cell-btn flex min-h-14 items-center justify-center px-2 text-center hover:bg-card", active ? "text-paper" : "text-mist hover:text-paper", className)}
    >
      <span className={cn("font-mono text-[10.5px] leading-tight tracking-[0.06em] uppercase sm:text-[12px]", active && "border-b border-cobalt pb-0.5")}>{children}</span>
    </button>
  );
}

function Section({ index, label, children }: { index: string; label: string; children: ReactNode }) {
  return (
    <section className="border-t border-line px-4 py-4 sm:px-5">
      <Mono as="h3" className="text-[12px]">
        {index} / {label}
      </Mono>
      <div className="mt-3">{children}</div>
    </section>
  );
}
