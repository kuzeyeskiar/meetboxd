"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { FILMS } from "@/data/films";
import { SEED_PROFILES } from "@/data/profiles";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { ProfileCard } from "../discover/ProfileCard";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { IconArrowRight } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { Button, Logo, ScoreRing } from "../ui/primitives";

const MARQUEE = FILMS.filter((_, i) => i % 3 === 0).slice(0, 18);

export function Landing() {
  const { t } = useI18n();
  const { profile } = useStore();
  const href = profile ? "/discover" : "/onboarding";
  const front = SEED_PROFILES[0]!;
  const back = SEED_PROFILES[7]!;

  return (
    <div className="relative z-10 flex min-h-dvh flex-col overflow-x-hidden">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-5 sm:h-20 sm:px-8">
        <Logo />
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <Link href={href} className="hidden sm:block">
            <Button size="sm" variant="ghost">
              {profile ? t.landing.ctaContinue : t.landing.cta}
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-14 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:pt-10">
        <div>
          <motion.p className="eyebrow" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <span className="mr-2 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-orange align-middle" />
            {t.landing.eyebrow}
          </motion.p>
          <motion.h1
            className="mt-5 font-serif text-[3.3rem] leading-[0.95] tracking-[-0.01em] text-balance sm:text-[4.6rem] xl:text-[5.6rem]"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            {t.landing.title}
          </motion.h1>
          <motion.p
            className="mt-6 max-w-xl text-[16px] leading-relaxed text-mist sm:text-[17px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
          >
            {t.landing.subtitle}
          </motion.p>
          <motion.div className="mt-9 flex flex-wrap items-center gap-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Link href={href}>
              <Button size="lg" variant="accent">
                {profile ? t.landing.ctaContinue : t.landing.cta} <IconArrowRight size={18} />
              </Button>
            </Link>
            {!profile && <span className="text-[13px] text-dim">{t.landing.ctaTime}</span>}
          </motion.div>

          <div className="mt-14 grid gap-6 border-t border-line pt-8 sm:grid-cols-3">
            {t.landing.features.map((f, i) => (
              <motion.div key={f.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.08 }}>
                <span className="font-serif text-xl text-dim tabular-nums">0{i + 1}</span>
                <h2 className="mt-1 text-[15px] font-semibold">{f.title}</h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-mist">{f.body}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Product still: two cards on the stage */}
        <div className="relative mx-auto h-[600px] w-full max-w-[420px]" aria-hidden>
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0, rotate: 0, x: 0 }}
            animate={{ opacity: 0.55, rotate: 5, x: 34, y: 18 }}
            transition={{ delay: 0.3, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <ProfileCard profile={back} />
          </motion.div>
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0, y: 40, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate: -3 }}
            transition={{ delay: 0.15, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <ProfileCard profile={front} />
            <span className="stamp absolute top-28 left-6 -rotate-[14deg] text-3xl text-green">{t.stamps.like}</span>
          </motion.div>
          <motion.div
            className="absolute -bottom-4 -left-4 rounded-full border border-line bg-ink-2 p-2 shadow-2xl sm:-left-10"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.9, type: "spring", stiffness: 260, damping: 16 }}
          >
            <ScoreRing score={91} size={84} stroke={4.5} />
          </motion.div>
        </div>
      </main>

      {/* Tonight's programme */}
      <section className="border-y border-line py-6" aria-label={t.landing.marquee}>
        <p className="eyebrow mx-auto mb-4 max-w-7xl px-5 sm:px-8">{t.landing.marquee}</p>
        <div className="overflow-hidden">
          <div className="marquee flex w-max gap-3">
            {[...MARQUEE, ...MARQUEE].map((f, i) => (
              <Poster key={`${f.id}-${i}`} film={f} className="w-24 sm:w-28" />
            ))}
          </div>
        </div>
      </section>

      <Disclaimer className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8" withTmdb />
    </div>
  );
}
