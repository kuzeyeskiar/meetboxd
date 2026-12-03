"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { eraLabel, genreLabel, vibeLabel } from "@/data/taxonomy";
import { directorProfile } from "@/lib/cinema/catalog";
import { inferEras, inferVibes, type Compatibility } from "@/lib/compatibility";
import { useI18n } from "@/lib/i18n";
import { portraitLoader } from "@/lib/images";
import type { Film, Profile } from "@/lib/types";
import { cn, filmKey, lt } from "@/lib/utils";
import { IconExternal, IconPin, IconTicket } from "../ui/Icons";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { FilmRating, MatchPill, ModeTag, Stars, Tag } from "../ui/primitives";
import { BreakdownBars, HighlightList } from "./CompatBreakdown";
import { PosterTile } from "./ProfileCard";

/** The full profile: an editorial page inside the bottom sheet. */
export function ProfileDetail({ profile, compat }: { profile: Profile; compat: Compatibility | null }) {
  const { t, locale } = useI18n();
  const topFive = profile.topFive?.length ? profile.topFive : profile.favorites;
  const shared = new Set(compat?.shared.favorites.map(filmKey) ?? []);
  const sharedDirectors = new Set(compat?.shared.directors ?? []);
  const bio = lt(profile.bio, locale);

  return (
    <article>
      {/* Hero */}
      <header className="relative aspect-[4/5] max-h-[64dvh] w-full overflow-hidden">
        <Portrait person={profile} sizes="(min-width: 768px) 560px, 100vw" preload />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "linear-gradient(to bottom, rgb(11 14 17 / 0.35), transparent 24%, transparent 55%, rgb(15 19 23 / 0.9) 90%, #0f1317)" }}
          aria-hidden
        />
        {compat && <MatchPill score={compat.score} className="absolute top-4 left-4" />}
        <div className="absolute inset-x-0 bottom-0 px-6 pb-4">
          <h2 className="flex items-baseline gap-3 font-serif text-[2.8rem] leading-none">
            {profile.displayName}
            <span className="font-sans text-[1.4rem] font-light text-paper/80 tabular-nums">{profile.age}</span>
          </h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-paper/75">
            <IconPin size={15} className="text-paper/55" />
            {profile.city}
            <span className="text-paper/35">·</span>
            <ModeTag mode={profile.mode} className="text-[14px]" />
            <span className="text-paper/35">·</span>
            <span className="text-paper/55">@{profile.username}</span>
          </p>
        </div>
      </header>

      <div className="flex flex-col px-6">
        {bio && <p className="mt-5 max-w-[60ch] text-[15.5px] leading-relaxed text-paper/88">{bio}</p>}
        {profile.letterboxd && (
          <a
            href={`https://letterboxd.com/${encodeURIComponent(profile.letterboxd)}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 self-start text-[13px] text-mist underline-offset-4 hover:text-paper hover:underline"
          >
            letterboxd.com/{profile.letterboxd} <IconExternal size={13} />
          </a>
        )}

        {profile.hotTake && (
          <Block>
            <figure className="border-l-2 border-amber pl-4">
              <figcaption className="label mb-1">{t.card.hotTake}</figcaption>
              <blockquote className="font-serif text-[1.55rem] leading-[1.2] italic">{lt(profile.hotTake, locale)}</blockquote>
            </figure>
          </Block>
        )}

        {compat && (
          <Block title={t.detail.why}>
            <HighlightList compat={compat} />
            <div className="mt-7">
              <h4 className="mb-4 text-[13px] text-mist">{t.detail.breakdown}</h4>
              <BreakdownBars compat={compat} />
            </div>
          </Block>
        )}

        <Block title={t.card.fourFavorites}>
          <div className="grid grid-cols-4 gap-2.5">
            {profile.favorites.map((f) => (
              <PosterTile key={f.id} film={f} shared={shared.has(filmKey(f))} sizes="(min-width: 768px) 125px, 23vw" />
            ))}
          </div>
        </Block>

        <Block title={t.card.directors}>
          <ul className="flex flex-col gap-4">
            {profile.directors.map((d) => (
              <DirectorRow key={d} name={d} shared={sharedDirectors.has(d)} sharedLabel={t.detail.youToo} />
            ))}
          </ul>
        </Block>

        {(profile.lastWatched || profile.doubleFeature) && (
          <Block>
            <div className="flex flex-col gap-5">
              {profile.lastWatched && (
                <FilmLine film={profile.lastWatched.film} kicker={t.card.lastWatched}>
                  <Stars rating={profile.lastWatched.rating} className="text-[15px]" />
                </FilmLine>
              )}
              {profile.doubleFeature && (
                <FilmLine
                  film={profile.doubleFeature.film}
                  kicker={
                    <span className="inline-flex items-center gap-1.5 text-amber">
                      <IconTicket size={14} /> {t.card.doubleFeature}
                    </span>
                  }
                >
                  {profile.doubleFeature.note && <p className="text-[14px] leading-snug text-paper/80 italic">“{lt(profile.doubleFeature.note, locale)}”</p>}
                </FilmLine>
              )}
            </div>
          </Block>
        )}

        <Block title={t.detail.topFive}>
          <ol className="flex flex-col">
            {topFive.slice(0, 5).map((f, i) => (
              <li key={f.id} className={cn("flex items-center gap-4 py-2.5", i > 0 && "hairline-t")}>
                <span className="w-4 font-serif text-[1.3rem] text-dim tabular-nums">{i + 1}</span>
                <Poster film={f} className="w-10" rounded="rounded-[5px]" sizes="40px" shadow={false} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14.5px] text-paper">{f.title}</div>
                  <div className="truncate text-[12.5px] text-mist tabular-nums">
                    {f.year}
                    {f.director && ` · ${f.director}`}
                  </div>
                </div>
                <FilmRating film={f} className="text-[13px] text-paper/70" />
              </li>
            ))}
          </ol>
        </Block>

        <Block title={t.detail.taste}>
          <div className="flex flex-wrap gap-1.5">
            {profile.genres.map((g) => (
              <Tag key={g} highlight={compat?.shared.genres.includes(g)}>
                {genreLabel(g, locale)}
              </Tag>
            ))}
            {inferEras(profile).map((e) => (
              <Tag key={e}>{eraLabel(e, locale)}</Tag>
            ))}
            {inferVibes(profile).map((v) => (
              <Tag key={v}>{vibeLabel(v, locale)}</Tag>
            ))}
          </div>
        </Block>
      </div>
    </article>
  );
}

function Block({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="hairline-t mt-7 pt-6">
      {title && <h3 className="mb-4 text-[13px] font-medium text-paper">{title}</h3>}
      {children}
    </section>
  );
}

function FilmLine({ film, kicker, children }: { film: Film; kicker: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex gap-4">
      <Poster film={film} className="w-16" sizes="64px" />
      <div className="min-w-0 pt-0.5">
        <p className="label">{kicker}</p>
        <p className="mt-1 font-serif text-[1.35rem] leading-tight">{film.title}</p>
        <p className="mt-0.5 text-[12.5px] text-mist tabular-nums">
          {film.year}
          {film.director && ` · ${film.director}`}
        </p>
        {children && <div className="mt-1.5">{children}</div>}
      </div>
    </div>
  );
}

/** A director with their real portrait (curated directory) and signature films. */
export function DirectorRow({ name, shared, sharedLabel }: { name: string; shared?: boolean; sharedLabel?: string }) {
  const d = directorProfile(name);
  return (
    <li className="flex items-center gap-3.5">
      {d?.photo && (
        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[32%] bg-card-2">
          <Image src={d.photo} alt={name} loader={portraitLoader} fill sizes="48px" className="object-cover object-top" />
          <span className="pointer-events-none absolute inset-0 rounded-[inherit] media-edge" aria-hidden />
        </span>
      )}
      <div className="min-w-0">
        <p className="flex items-baseline gap-2 font-serif text-[1.25rem] leading-tight italic">
          {name}
          {shared && <span className="font-sans text-[11px] not-italic text-amber">{sharedLabel}</span>}
        </p>
        {d?.knownFor.length ? <p className="truncate text-[12.5px] text-mist">{d.knownFor.slice(0, 2).join(", ")}</p> : null}
      </div>
    </li>
  );
}
