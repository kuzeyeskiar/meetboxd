"use client";

import type { ReactNode } from "react";
import { eraLabel, genreLabel, vibeLabel } from "@/data/taxonomy";
import { inferEras, inferVibes, type Compatibility } from "@/lib/compatibility";
import { describeHighlight } from "@/lib/highlights";
import { useI18n } from "@/lib/i18n";
import type { Film, Profile } from "@/lib/types";
import { cn, filmKey, lt } from "@/lib/utils";
import { AuteurButton, FilmButton } from "../dossier/FilmButton";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { captionLang, FilmRating, filmCaption, FilmTitle, Mono, Stars, Tag } from "../ui/primitives";
import { DirectorTile, DoubleFeatureCell, NameBlock, OverlapCell, pad2 } from "./Dossier";
import { PosterTile } from "./ProfileCard";

/** FULL DOSSIER: everything on one person, as numbered, 1px-ruled sections. */
export function ProfileDetail({ profile, compat }: { profile: Profile; compat: Compatibility | null }) {
  const { t, locale } = useI18n();
  const topFive = profile.topFive?.length ? profile.topFive : profile.favorites;
  const shared = new Set(compat?.shared.favorites.map(filmKey) ?? []);
  const bio = lt(profile.bio, locale);
  let n = 0;
  const idx = () => pad2(++n);

  return (
    <article>
      <div className="relative aspect-[4/5] max-h-[62dvh] w-full">
        <Portrait person={profile} ratio={1.25} sizes="(min-width: 768px) 600px, 100vw" preload />
      </div>
      <NameBlock profile={profile} compat={compat} />

      {bio && (
        <Section index={idx()} label={t.detail.about}>
          <p className="max-w-[60ch] text-[15.5px] leading-relaxed text-paper/90">{bio}</p>
          <p className="mono mt-3">
            @{profile.username}
            {profile.letterboxd && (
              <>
                {" · "}
                <a href={`https://letterboxd.com/${encodeURIComponent(profile.letterboxd)}/`} target="_blank" rel="noopener noreferrer" className="text-paper underline-offset-4 hover:underline">
                  letterboxd.com/{profile.letterboxd} ↗
                </a>
              </>
            )}
          </p>
        </Section>
      )}

      {profile.hotTake && (
        <Section index={idx()} label={t.card.hotTake}>
          <blockquote className="text-[1.5rem] leading-[1.25] tracking-[-0.01em] text-paper">“{lt(profile.hotTake, locale)}”</blockquote>
        </Section>
      )}

      {compat && (
        <>
          <Section index={idx()} label={t.detail.why}>
            {compat.highlights.length ? (
              <ul className="flex flex-col">
                {compat.highlights.slice(0, 6).map((h, i) => (
                  <li key={`${h.kind}-${i}`} className={cn("flex gap-3 py-2 text-[14.5px] leading-snug text-paper/90", i > 0 && "border-t border-line")}>
                    <span className="mono shrink-0 pt-0.5">{pad2(i + 1)}</span>
                    {describeHighlight(h, t, locale)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-mist">{t.detail.noHighlights}</p>
            )}
          </Section>
          <OverlapCell compat={compat} className="border-t border-line" />
        </>
      )}

      <Section index={idx()} label={t.card.fourFavorites}>
        <div className="grid grid-cols-4 gap-2.5">
          {profile.favorites.map((f) => (
            <FilmButton key={f.id} film={f}>
              <PosterTile film={f} shared={shared.has(filmKey(f))} sizes="(min-width: 768px) 135px, 23vw" />
            </FilmButton>
          ))}
        </div>
      </Section>

      <Section index={idx()} label={t.card.directors}>
        <ul className="grid grid-cols-3 gap-3">
          {profile.directors.map((d) => (
            <li key={d}>
              <AuteurButton name={d}>
                <DirectorTile name={d} />
              </AuteurButton>
            </li>
          ))}
        </ul>
      </Section>

      {profile.lastWatched && (
        <Section index={idx()} label={t.card.lastWatched}>
          <FilmLine film={profile.lastWatched.film}>
            <Stars rating={profile.lastWatched.rating} className="text-[18px]" />
          </FilmLine>
        </Section>
      )}

      <DoubleFeatureCell profile={profile} className="border-t border-line" />

      {profile.watchlist && profile.watchlist.length > 0 && (
        <Section index={idx()} label={compat?.shared.watchlist.length ? `${t.detail.watchlist} // ${t.discover.bothWant} ${pad2(compat.shared.watchlist.length)}` : t.detail.watchlist}>
          <ul className="grid grid-cols-5 gap-2">
            {profile.watchlist.slice(0, 5).map((f) => {
              const both = compat?.shared.watchlist.some((w) => filmKey(w) === filmKey(f));
              return (
                <li key={f.id}>
                  <FilmButton film={f} className="relative">
                    <Poster film={f} sizes="110px" />
                    {both && <span className="absolute top-1 left-1 bg-cobalt px-1 py-0.5 font-mono text-[8.5px] leading-none tracking-[0.06em] text-white uppercase">{t.detail.both}</span>}
                  </FilmButton>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section index={idx()} label={t.detail.topFive}>
        <ol className="flex flex-col">
          {topFive.slice(0, 5).map((f, i) => (
            <li key={f.id} className={cn(i > 0 && "border-t border-line")}>
              <FilmButton film={f} className="flex items-center gap-4 py-2.5">
                <span className="mono w-6">{pad2(i + 1)}</span>
                <Poster film={f} className="w-10" sizes="40px" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] text-paper">
                    <FilmTitle film={f} />
                  </div>
                  <div lang={captionLang(f)} className="mono mt-0.5 truncate text-[11px]">
                    {filmCaption(f)}
                  </div>
                </div>
                <FilmRating film={f} className="text-[11px] text-mist" />
              </FilmButton>
            </li>
          ))}
        </ol>
      </Section>

      <Section index={idx()} label={t.detail.taste}>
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
      </Section>
    </article>
  );
}

function Section({ index, label, children }: { index: string; label: string; children: ReactNode }) {
  return (
    <section className="border-t border-line px-4 py-4 sm:px-5">
      <Mono as="h3" className="text-[12px] sm:text-[13px]">
        {index} / {label}
      </Mono>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function FilmLine({ film, children }: { film: Film; children?: ReactNode }) {
  return (
    <div className="flex gap-4">
      <FilmButton film={film} className="w-16 shrink-0">
        <Poster film={film} className="w-16" sizes="64px" />
      </FilmButton>
      <div className="min-w-0">
        <p className="display text-[1.8rem] text-paper">
          <FilmTitle film={film} />
        </p>
        <p lang={captionLang(film)} className="mono mt-1">
          {filmCaption(film)}
        </p>
        {children && <div className="mt-2">{children}</div>}
      </div>
    </div>
  );
}
