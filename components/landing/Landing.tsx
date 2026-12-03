"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { FILMS } from "@/data/films";
import { SEED_PROFILES } from "@/data/profiles";
import { computeCompatibility } from "@/lib/compatibility";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { ProfileCard } from "../discover/ProfileCard";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { IconArrowRight } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { buttonClass, Logo } from "../ui/primitives";

const EASE = [0.23, 1, 0.32, 1] as const;
const MARQUEE = ["in-the-mood-for-love", "stalker", "persona", "paris-texas", "perfect-blue", "vertigo", "portrait-of-a-lady-on-fire", "yi-yi", "aftersun", "the-red-shoes", "cleo-from-5-to-7", "burning", "mulholland-drive", "tokyo-story", "suspiria", "past-lives", "chungking-express", "seven-samurai"]
  .map((id) => FILMS.find((f) => f.id === id))
  .filter((f) => f !== undefined);

const front = SEED_PROFILES.find((p) => p.id === "defne")!;
const back = SEED_PROFILES.find((p) => p.id === "camille")!;
// A plausible viewer for the preview: someone who shares Defne's Wong Kar-wai streak.
const previewCompat = computeCompatibility(SEED_PROFILES.find((p) => p.id === "seoyeon")!, front);

export function Landing() {
  const { t } = useI18n();
  const { profile } = useStore();
  const href = profile ? "/discover" : "/onboarding";
  const cta = profile ? t.landing.ctaContinue : t.landing.cta;

  return (
    <div className="relative z-10 flex min-h-dvh flex-col overflow-x-clip">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-5 sm:h-20 sm:px-8">
        <Logo />
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <Link href={href} className="press hidden h-9 items-center rounded-full border border-line-strong px-4 text-[13px] text-paper hover:bg-white/[0.04] sm:inline-flex">
            {profile ? t.landing.ctaContinueShort : t.landing.signIn}
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-14 px-5 pt-4 pb-20 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pt-6">
        <div className="max-w-2xl">
          <motion.p className="kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
            {t.landing.eyebrow}
          </motion.p>
          <motion.h1
            className="mt-5 pb-2 font-serif text-[3.25rem] leading-[0.98] tracking-[-0.01em] sm:text-[4.5rem] xl:text-[5.4rem]"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            {t.landing.titleA && `${t.landing.titleA} `}
            <em className="text-amber">{t.landing.titleEm}</em> {t.landing.titleB}
          </motion.h1>
          <motion.p
            className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-mist"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.5, ease: EASE }}
          >
            {t.landing.subtitle}
          </motion.p>
          <motion.div
            className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.45, ease: EASE }}
          >
            <Link href={href} className={buttonClass("accent", "lg")}>
              {cta} <IconArrowRight size={18} />
            </Link>
            {!profile && <span className="text-[14px] text-dim">{t.landing.ctaTime}</span>}
          </motion.div>
        </div>

        {/* The product, as it is: two cards on the stage */}
        <div className="relative mx-auto h-[560px] w-full max-w-[400px] sm:h-[620px]" aria-hidden>
          <motion.div
            className="absolute inset-0 hidden sm:block"
            initial={{ opacity: 0, rotate: 0, x: 0 }}
            animate={{ opacity: 1, rotate: 6, x: 40, y: 16 }}
            transition={{ delay: 0.2, duration: 0.7, ease: EASE }}
          >
            <ProfileCard profile={back} />
            <div className="absolute inset-0 rounded-[1.75rem] bg-ink/55" />
          </motion.div>
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0, y: 24, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate: -2.5 }}
            transition={{ delay: 0.1, duration: 0.7, ease: EASE }}
          >
            <ProfileCard profile={front} compat={previewCompat} preload />
            <span className="stamp absolute top-20 left-6 -rotate-[10deg] text-[1.35rem] text-amber">{t.stamps.like}</span>
          </motion.div>
        </div>
      </main>

      {/* Tonight's programme */}
      <section className="hairline-t py-8" aria-label={t.landing.marquee}>
        <p className="mx-auto mb-5 max-w-7xl px-5 font-serif text-[1.35rem] text-paper/90 italic sm:px-8">{t.landing.marquee}</p>
        <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
          <div className="marquee flex w-max gap-3.5">
            {[...MARQUEE, ...MARQUEE].map((f, i) => (
              <Poster key={`${f.id}-${i}`} film={f} className="w-24 sm:w-28" sizes="112px" />
            ))}
          </div>
        </div>
      </section>

      {/* How it works: one statement, three plain lines */}
      <section className="hairline-t mx-auto grid w-full max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.2fr] lg:gap-20 lg:py-28">
        <h2 className="max-w-md font-serif text-[2.6rem] leading-[1.05] sm:text-[3.2rem]">{t.landing.statement}</h2>
        <ol className="flex flex-col">
          {t.landing.features.map((f, i) => (
            <li key={f.title} className="hairline-t grid grid-cols-[3rem_1fr] gap-4 py-6 first:border-t-0 first:pt-0">
              <span className="font-serif text-[1.6rem] leading-none text-amber tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-[17px] font-medium text-paper">{f.title}</h3>
                <p className="mt-1.5 max-w-[52ch] text-[15px] leading-relaxed text-mist">{f.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <Disclaimer className="hairline-t mx-auto w-full max-w-7xl px-5 py-8 sm:px-8" withSources />
    </div>
  );
}
