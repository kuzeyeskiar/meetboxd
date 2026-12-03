"use client";

import { useMemo, type ReactNode } from "react";
import { FILMS } from "@/data/films";
import { directorByName } from "@/data/taxonomy";
import { filmsBy, followersOf } from "@/lib/archive";
import { useDossier } from "@/lib/dossier";
import { useI18n } from "@/lib/i18n";
import { personLang } from "@/lib/locale-text";
import { useStore } from "@/lib/store";
import { Headshot } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { FilmTitle, Mono } from "../ui/primitives";
import { DirectorFace } from "./DirectorFace";
import { FilmButton } from "./FilmButton";

const pad2 = (n: number) => String(n).padStart(2, "0");

/** AUTEUR DOSSIER: portrait, signature films in the archive, and the cinephiles who follow them. */
export function AuteurDossier({ name }: { name: string }) {
  const { t } = useI18n();
  const { candidates, compat } = useStore();
  const { openPerson } = useDossier();
  const d = directorByName(name);
  const display = d?.name ?? name;
  const films = useMemo(() => filmsBy(directorByName(name)?.name ?? name, FILMS), [name]);
  const followers = useMemo(() => followersOf(directorByName(name)?.name ?? name, candidates), [name, candidates]);

  return (
    <article>
      <header className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] border-b border-line sm:grid-cols-[220px_1fr]">
        <div className="border-r border-line p-4 sm:p-5">
          <DirectorFace name={display} fill />
        </div>
        <div className="flex min-w-0 flex-col p-4 sm:p-5">
          <Mono className="text-[11px]">{t.auteur.dossier}</Mono>
          <h2 lang={personLang(display)} className="display mt-2 text-[2.4rem] break-words text-paper sm:text-[3.2rem]">
            {display}
          </h2>
          {d?.knownFor.length ? (
            <div className="mt-auto pt-4">
              <Mono className="text-[11px]">{t.auteur.knownFor}</Mono>
              <ul lang="en" className="mt-1.5 flex flex-col gap-0.5 text-[14px] leading-snug text-paper/90">
                {d.knownFor.map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </header>

      <Section index="01" label={`${t.auteur.inArchive} // ${t.archive.filmsCount(films.length)}`}>
        {films.length ? (
          <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {films.map((f) => (
              <li key={f.id}>
                <FilmButton film={f}>
                  <Poster film={f} sizes="140px" />
                  <span className="mt-1.5 block truncate text-[13px] text-paper">
                    <FilmTitle film={f} />
                  </span>
                  <span className="mono block text-[10.5px] tabular-nums">{f.year}</span>
                </FilmButton>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-mist">{t.auteur.noFilms}</p>
        )}
      </Section>

      <Section index="02" label={`${t.auteur.followers} // ${pad2(followers.length)}`}>
        {followers.length ? (
          <ul className="-mx-4 sm:-mx-5">
            {followers.map(({ profile: p, reasons, films: theirs }) => {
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
                        {reasons.includes("follows") && <span className="inline-flex h-5 items-center bg-cobalt px-1.5 font-mono text-[9.5px] tracking-[0.06em] text-white uppercase">{t.auteur.follows}</span>}
                        {theirs.slice(0, 2).map((f) => (
                          <span key={f.id} className="inline-flex h-5 items-center gap-1 border border-line px-1.5 font-mono text-[9.5px] tracking-[0.06em] text-mist uppercase">
                            <FilmTitle film={f} /> <span>{t.auteur.inFour}</span>
                          </span>
                        ))}
                      </span>
                    </span>
                    {c && <span className="shrink-0 bg-cobalt px-2 py-1 font-mono text-[11px] text-white tabular-nums">{t.common.percent(c.score)}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[14px] text-mist">{t.auteur.nobody}</p>
        )}
      </Section>

      {d?.imdbId && (
        <div className="border-t border-line px-4 py-4 sm:px-5">
          <a href={`https://www.imdb.com/name/${d.imdbId}/`} target="_blank" rel="noopener noreferrer" className="font-mono text-[12px] tracking-[0.06em] text-paper uppercase underline-offset-4 hover:underline">
            {t.auteur.imdb} · {d.imdbId} ↗
          </a>
        </div>
      )}
    </article>
  );
}

function Section({ index, label, children }: { index: string; label: string; children: ReactNode }) {
  return (
    <section className="border-t border-line px-4 py-4 first:border-t-0 sm:px-5">
      <Mono as="h3" className="text-[12px]">
        {index} / {label}
      </Mono>
      <div className="mt-3">{children}</div>
    </section>
  );
}
