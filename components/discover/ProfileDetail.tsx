"use client";

import { eraLabel, genreLabel, vibeLabel } from "@/data/taxonomy";
import { inferEras, inferVibes, type Compatibility } from "@/lib/compatibility";
import { useI18n } from "@/lib/i18n";
import type { Profile } from "@/lib/types";
import { lt } from "@/lib/utils";
import { IconExternal, IconQuote, IconTicket } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { Avatar, Label, ModeBadge, ScoreRing, Stars, Tag } from "../ui/primitives";
import { BreakdownBars, HighlightList } from "./CompatBreakdown";
import { PosterTile } from "./ProfileCard";

/** Full profile — the expandable drawer behind every card. */
export function ProfileDetail({ profile, compat }: { profile: Profile; compat: Compatibility | null }) {
  const { t, locale } = useI18n();
  const topFive = profile.topFive?.length ? profile.topFive : profile.favorites;
  return (
    <div className="flex flex-col gap-8 pt-1">
      <header className="flex items-center gap-4">
        <Avatar profile={profile} size={64} />
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-[2.1rem] leading-none">
            {profile.displayName} <span className="font-sans text-xl font-light text-mist tabular-nums">{profile.age}</span>
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-mist">
            <ModeBadge mode={profile.mode} />
            <span>{profile.city}</span>
            <span className="text-dim">@{profile.username}</span>
          </div>
        </div>
        {compat && <ScoreRing score={compat.score} size={64} label={t.card.compat} />}
      </header>

      <section>
        <Label className="mb-2">{t.detail.about}</Label>
        <p className="text-[15px] leading-relaxed text-paper/90">{lt(profile.bio, locale)}</p>
        {profile.letterboxd && (
          <a
            href={`https://letterboxd.com/${encodeURIComponent(profile.letterboxd)}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-mist underline-offset-4 hover:text-paper hover:underline"
          >
            @{profile.letterboxd} {t.detail.letterboxd} <IconExternal size={13} />
          </a>
        )}
      </section>

      {compat && (
        <section className="rounded-2xl border border-line bg-card p-5">
          <Label className="mb-4 text-green!">{t.detail.why}</Label>
          <HighlightList compat={compat} />
          <div className="my-5 h-px bg-line" />
          <Label className="mb-3">{t.detail.breakdown}</Label>
          <BreakdownBars compat={compat} />
        </section>
      )}

      <section>
        <Label className="mb-3">{t.card.fourFavorites}</Label>
        <div className="grid grid-cols-4 gap-2.5">
          {profile.favorites.map((f) => (
            <PosterTile key={f.id} film={f} />
          ))}
        </div>
      </section>

      <section>
        <Label className="mb-3">{t.detail.topFive}</Label>
        <ol className="flex flex-col divide-y divide-line">
          {topFive.slice(0, 5).map((f, i) => (
            <li key={f.id} className="flex items-center gap-3.5 py-2.5">
              <span className="w-5 font-serif text-xl text-dim tabular-nums">{i + 1}</span>
              <Poster film={f} className="w-9 shrink-0" rounded="rounded" />
              <div className="min-w-0">
                <div className="truncate text-[14px] font-medium">{f.title}</div>
                <div className="truncate text-[12px] text-mist tabular-nums">
                  {f.year}
                  {f.director && ` · ${f.director}`}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <div>
          <Label className="mb-2">{t.card.directors}</Label>
          <ul className="space-y-1 font-serif text-lg italic text-paper/90">
            {profile.directors.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
        <div>
          <Label className="mb-2">{t.detail.eras}</Label>
          <div className="flex flex-wrap gap-1.5">
            {inferEras(profile).map((e) => (
              <Tag key={e}>{eraLabel(e, locale)}</Tag>
            ))}
          </div>
          <Label className="mt-4 mb-2">{t.detail.vibes}</Label>
          <div className="flex flex-wrap gap-1.5">
            {inferVibes(profile).map((v) => (
              <Tag key={v}>{vibeLabel(v, locale)}</Tag>
            ))}
          </div>
        </div>
      </section>

      <section>
        <Label className="mb-2">{t.onboarding.fields.genres}</Label>
        <div className="flex flex-wrap gap-1.5">
          {profile.genres.map((g) => (
            <Tag key={g}>{genreLabel(g, locale)}</Tag>
          ))}
        </div>
      </section>

      {profile.hotTake && (
        <figure className="relative rounded-2xl border border-line bg-card px-5 py-5">
          <IconQuote size={22} className="absolute -top-3 left-4 text-orange" />
          <figcaption className="eyebrow mb-2 text-orange!">{t.card.hotTake}</figcaption>
          <blockquote className="font-serif text-[1.4rem] leading-snug">{lt(profile.hotTake, locale)}</blockquote>
        </figure>
      )}

      <section className="grid grid-cols-2 gap-3">
        {profile.lastWatched && (
          <div className="flex gap-3 rounded-2xl border border-line p-3">
            <Poster film={profile.lastWatched.film} className="w-12 shrink-0" rounded="rounded" />
            <div className="min-w-0">
              <div className="eyebrow mb-1 text-[10px]!">{t.card.lastWatched}</div>
              <div className="truncate text-[14px] font-medium">{profile.lastWatched.film.title}</div>
              <Stars rating={profile.lastWatched.rating} />
            </div>
          </div>
        )}
        {profile.doubleFeature && (
          <div className="flex gap-3 rounded-2xl border border-blue/25 bg-blue/[0.04] p-3">
            <Poster film={profile.doubleFeature.film} className="w-12 shrink-0" rounded="rounded" />
            <div className="min-w-0">
              <div className="eyebrow mb-1 flex items-center gap-1 text-[10px]! text-blue!">
                <IconTicket size={12} /> {t.card.doubleFeature}
              </div>
              <div className="truncate text-[14px] font-medium">{profile.doubleFeature.film.title}</div>
              {profile.doubleFeature.note && <p className="mt-0.5 line-clamp-2 text-[12px] text-mist">{lt(profile.doubleFeature.note, locale)}</p>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
