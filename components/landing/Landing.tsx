"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useMemo } from "react";
import { FILMS } from "@/data/films";
import { SAMPLE_PROFILE_DRAFT, SEED_PROFILES } from "@/data/profiles";
import { DIRECTORS } from "@/data/taxonomy";
import { computeCompatibility } from "@/lib/compatibility";
import { useMediaQuery } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import type { Profile } from "@/lib/types";
import { cityLabel, upper } from "@/lib/locale-text";
import { lt } from "@/lib/utils";
import { FilmButton } from "../dossier/FilmButton";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { FitText } from "../ui/FitText";
import { Portrait } from "../ui/Portrait";
import { Poster, Still } from "../ui/Poster";
import { buttonClass, captionLang, filmCaption, Logo, MatchBlock, PersonName } from "../ui/primitives";

const EASE = [0.23, 1, 0.32, 1] as const;
const FEATURED = SEED_PROFILES.find((p) => p.id === "defne")!;
const STRIP = ["in-the-mood-for-love", "portrait-of-a-lady-on-fire", "past-lives", "aftersun", "chungking-express", "cleo-from-5-to-7"]
  .map((id) => FILMS.find((f) => f.id === id))
  .filter((f) => f?.still) as typeof FILMS;

/** The sample profile stands in as the viewer until you've made your own. */
const SAMPLE_VIEWER = { ...SAMPLE_PROFILE_DRAFT, id: "sample", createdAt: "" } as Profile;

export function Landing() {
  const { t, locale } = useI18n();
  const { profile } = useStore();
  const href = profile ? "/discover" : "/onboarding";
  const city = upper(cityLabel(profile?.city || "Istanbul", locale), locale);
  const score = useMemo(() => computeCompatibility(profile ?? SAMPLE_VIEWER, FEATURED).score, [profile]);
  const quote = lt(FEATURED.hotTake, locale).split(/(?<=[.!?])\s/)[0];
  const sm = useMediaQuery("(min-width: 640px)");

  return (
    <div className="relative flex min-h-dvh flex-col">
      {/* Masthead */}
      <header className="grid h-16 grid-cols-[auto_1fr_auto] items-center border-b border-line px-2.5 min-[360px]:px-4 sm:h-[72px] sm:px-5">
        <Logo className="text-[1.6rem] min-[360px]:text-[1.9rem] sm:text-[2.4rem]" />
        <p className="mono hidden justify-self-center text-[13px] md:block">{t.landing.stats(city, FILMS.length, DIRECTORS.length)}</p>
        <div className="col-start-3 flex items-center gap-1.5 min-[360px]:gap-3 sm:gap-5">
          <LanguageToggle />
          <Link href={href} className="press display grid h-11 place-items-center bg-paper px-2.5 text-[1.2rem] whitespace-nowrap min-[360px]:px-3 text-ink hover:bg-white sm:px-5 sm:text-[1.35rem]">
            {profile ? t.landing.continue : t.landing.enter}
          </Link>
        </div>
      </header>

      {/* Headline band */}
      <section className="border-b border-line px-4 py-5 sm:px-5 md:py-6">
        <FitText className="text-paper">{t.landing.headline}</FitText>
      </section>

      {/* Showcase: the person | their Four */}
      <section className="grid grid-cols-1 border-b border-line lg:grid-cols-[minmax(0,41.5fr)_minmax(0,58.5fr)]">
        <motion.div
          className="flex flex-col p-4 sm:p-5 lg:border-r lg:border-line"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          <div className="relative aspect-[4/5] w-full sm:aspect-[16/10]">
            <Portrait person={FEATURED} ratio={sm ? 0.62 : 1.25} position="50% 28%" sizes="(min-width: 1024px) 42vw, 100vw" preload />
            <span className="pointer-events-none absolute inset-0 media-edge" aria-hidden />
          </div>
          <div className="mt-4 flex h-11 items-stretch border border-line">
            <p className="flex min-w-0 flex-1 items-center px-3 font-mono text-[12px] tracking-[0.06em] text-paper uppercase sm:text-[13px]">
              <span className="truncate">
                01 / <PersonName name={FEATURED.displayName} />, {FEATURED.age} · {city}
              </span>
            </p>
            <MatchBlock score={score} className="h-auto" />
          </div>
        </motion.div>

        <motion.div
          className="flex flex-col border-t border-line lg:border-t-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.06, ease: EASE }}
        >
          <ul className="grid grid-cols-4 gap-2.5 p-4 sm:gap-4 sm:p-5">
            {FEATURED.favorites.map((f) => (
              <li key={f.id} className="min-w-0">
                <FilmButton film={f} className="border border-line p-[3px] hover:border-line-strong">
                  <Poster film={f} sizes="(min-width: 1024px) 13vw, 23vw" preload />
                </FilmButton>
                <p lang={captionLang(f)} className="mono mt-2.5 truncate text-[10px] sm:text-[12px]" title={`${f.title} (${f.year})`}>
                  {filmCaption(f)}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col gap-4 border-t border-line p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <blockquote className="text-[1.55rem] leading-tight font-medium tracking-[-0.01em] text-paper sm:text-[2rem]">“{quote}”</blockquote>
            <Link href={href} className={buttonClass("accent", "lg", "shrink-0 self-start sm:self-auto")}>
              {profile ? t.landing.continue : t.landing.buildFour} <span aria-hidden>→</span>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Now screening */}
      <section className="flex items-stretch gap-2.5 border-b border-line p-4 sm:p-5" aria-label={t.landing.nowScreening}>
        <div className="flex shrink-0 items-center bg-card-2 px-4 sm:w-[22%] sm:px-4">
          <p className="font-mono text-[12px] tracking-[0.06em] text-paper uppercase sm:text-[14px]">
            {t.landing.nowScreening} <span className="text-mist">· {city}</span>
          </p>
        </div>
        <ul className="no-scrollbar flex min-w-0 flex-1 gap-2.5 overflow-x-auto">
          {STRIP.map((f) => (
            <li key={f.id} className="w-[44vw] shrink-0 sm:w-auto sm:flex-1" title={`${f.title} (${f.year})`}>
              <FilmButton film={f}>
                <Still film={f} sizes="(min-width: 640px) 14vw, 44vw" />
              </FilmButton>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section className="grid grid-cols-1 md:grid-cols-3">
        {t.landing.features.map((f, i) => (
          <div key={f.title} className="border-b border-line p-5 md:border-r md:last:border-r-0 lg:p-8">
            <p className="mono">{String(i + 1).padStart(2, "0")} /</p>
            <h2 className="display mt-4 text-[2.4rem] text-paper">{f.title}</h2>
            <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-mist">{f.body}</p>
          </div>
        ))}
      </section>

      <Disclaimer className="px-4 py-6 sm:px-5" withSources />
    </div>
  );
}
