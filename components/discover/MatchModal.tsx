"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FILMS } from "@/data/films";
import { genreLabel } from "@/data/taxonomy";
import { suggestFirstDateFilm, type DateFilmReason } from "@/lib/compatibility";
import { useI18n } from "@/lib/i18n";
import { canvasToBlob, renderShareCard } from "@/lib/share-card";
import type { Match, Profile } from "@/lib/types";
import { IconChat, IconCheck, IconCopy, IconDownload, IconTicket, IconX } from "../ui/Icons";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { Button, FilmRating } from "../ui/primitives";

const EASE = [0.23, 1, 0.32, 1] as const;

export function MatchModal({ match, me, them, onClose }: { match: Match | null; me: Profile; them: Profile | undefined; onClose: () => void }) {
  const open = Boolean(match && them);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>{match && them && <MatchScreen key={match.id} match={match} me={me} them={them} onClose={onClose} />}</AnimatePresence>,
    document.body,
  );
}

function MatchScreen({ match, me, them, onClose }: { match: Match; me: Profile; them: Profile; onClose: () => void }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const dateFilm = useMemo(() => suggestFirstDateFilm(me, them, FILMS), [me, them]);

  const reasonText = (r: DateFilmReason) => {
    switch (r.kind) {
      case "bothDirector":
        return t.match.reason.bothDirector(r.director);
      case "oneDirector":
        return t.match.reason.oneDirector(r.director);
      case "sharedGenre":
        return t.match.reason.sharedGenre(genreLabel(r.genre, locale).toLocaleLowerCase(locale));
      case "pick":
        return t.match.reason.pick();
      case "wildcard":
        return t.match.reason.wildcard();
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 overflow-y-auto bg-[rgb(8_10_13/0.94)] backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.25 }}
      role="dialog"
      aria-modal="true"
      aria-label={t.match.title}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t.common.close}
        className="press glass fixed top-4 right-4 z-10 grid h-11 w-11 place-items-center rounded-full text-paper/80 hover:text-paper"
      >
        <IconX size={18} />
      </button>

      <div className="relative mx-auto flex min-h-full max-w-5xl flex-col items-center px-5 pt-14 pb-12 sm:px-8 sm:pt-16">
        {/* Lead: the two of you */}
        <div className="relative flex items-center justify-center">
          <PortraitCard profile={me} from={-1} />
          <PortraitCard profile={them} from={1} />
        </div>

        <motion.div className="mt-8 text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.5, ease: EASE }}>
          <h1 className="pb-1 font-serif text-[3rem] leading-[1.05] italic sm:text-[4.6rem]">{t.match.title}</h1>
          <p className="mt-2 text-[15px] text-mist">{match.via === "super" ? t.match.viaSuper(them.displayName) : t.match.subtitle(them.displayName)}</p>
          <p className="mt-6 flex items-baseline justify-center gap-2.5">
            <span className="font-serif text-[3.4rem] leading-none text-amber tabular-nums">{t.common.percent(match.score)}</span>
            <span className="text-[14px] text-paper/70">{t.match.compat}</span>
          </p>
        </motion.div>

        {/* Support: both Four Favorites, then the plan */}
        <motion.div
          className="mt-10 grid w-full gap-8 md:grid-cols-2 md:gap-10"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22, duration: 0.45, ease: EASE }}
        >
          <Strip profile={me} label={t.match.you} />
          <Strip profile={them} label={them.displayName.split(" ")[0]!} />
        </motion.div>

        <motion.div
          className="hairline-t mt-10 grid w-full gap-8 pt-8 md:grid-cols-[1.15fr_1fr] md:gap-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          {dateFilm && (
            <section className="flex gap-5">
              <Poster film={dateFilm.film} className="w-28 sm:w-32" sizes="128px" />
              <div className="min-w-0">
                <p className="label inline-flex items-center gap-1.5 text-amber">
                  <IconTicket size={14} /> {t.match.firstDate}
                </p>
                <h2 className="mt-1.5 font-serif text-[1.9rem] leading-tight">{dateFilm.film.title}</h2>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[13px] text-mist tabular-nums">
                  <span>
                    {dateFilm.film.year} · {dateFilm.film.director}
                    {dateFilm.film.runtime ? ` · ${t.common.minutes(dateFilm.film.runtime)}` : ""}
                  </span>
                  <FilmRating film={dateFilm.film} className="text-paper/80" />
                </p>
                <p className="mt-3 text-[14px] leading-relaxed text-paper/85">{reasonText(dateFilm.reason)}</p>
              </div>
            </section>
          )}
          <SharePanel me={me} them={them} score={match.score} />
        </motion.div>

        <div className="mt-10 flex w-full max-w-md flex-col gap-3 sm:flex-row">
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            onClick={() => {
              onClose();
              router.push(`/matches/${match.id}`);
            }}
          >
            <IconChat size={18} /> {t.match.startChat}
          </Button>
          <Button size="lg" variant="ghost" className="flex-1" onClick={onClose}>
            {t.match.keepSwiping}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

/** Portrait that slides in from its side and settles at a slight angle, overlapping its partner. */
function PortraitCard({ profile, from }: { profile: Profile; from: 1 | -1 }) {
  return (
    <motion.div
      className="relative aspect-[3/4] w-[8.5rem] overflow-hidden rounded-[1.25rem] bg-card sm:w-44"
      style={{ boxShadow: "var(--shadow-card)", zIndex: from === 1 ? 2 : 1, marginLeft: from === 1 ? "-1.25rem" : 0 }}
      initial={{ opacity: 0, x: 70 * from, rotate: 0 }}
      animate={{ opacity: 1, x: 0, rotate: 5 * from }}
      transition={{ type: "spring", stiffness: 210, damping: 24 }}
    >
      <Portrait person={profile} sizes="(min-width: 640px) 176px, 136px" />
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] media-edge" aria-hidden />
    </motion.div>
  );
}

function Strip({ profile, label }: { profile: Profile; label: string }) {
  return (
    <div>
      <p className="mb-3 text-[13px] text-mist">{label}</p>
      <div className="grid grid-cols-4 gap-2.5">
        {profile.favorites.map((f) => (
          <Poster key={f.id} film={f} sizes="(min-width: 768px) 110px, 22vw" />
        ))}
      </div>
    </div>
  );
}

function SharePanel({ me, them, score }: { me: Profile; them: Profile; score: number }) {
  const { t } = useI18n();
  const [preview, setPreview] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const shareText = t.match.shareText(me.displayName, them.displayName, score);
  const input = useMemo(
    () => ({ me, them, score, title: t.match.title, youLabel: t.match.you, footer: t.match.compat, percent: t.common.percent(score) }),
    [me, them, score, t],
  );

  useEffect(() => {
    let alive = true;
    renderShareCard(input)
      .then((c) => alive && setPreview(c.toDataURL("image/jpeg", 0.85)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [input]);

  const download = async () => {
    const canvas = await renderShareCard(input);
    const blob = await canvasToBlob(canvas);
    const file = new File([blob], "meetboxd-double-feature.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: shareText });
        return;
      } catch {
        /* cancelled: fall through to download */
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <section className="flex gap-5">
      <div className="relative aspect-[4/5] w-28 shrink-0 self-start overflow-hidden rounded-lg bg-card sm:w-32" style={{ boxShadow: "var(--shadow-poster)" }}>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element -- generated data URL
          <img src={preview} alt={t.match.shareTitle} className="h-full w-full object-cover" />
        )}
        <span className="pointer-events-none absolute inset-0 rounded-[inherit] media-edge" aria-hidden />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[14px] font-medium text-paper">{t.match.shareTitle}</p>
        <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-mist">{shareText}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          <a
            href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-3.5 text-[13px] font-medium text-ink hover:bg-white"
          >
            <span className="font-semibold">𝕏</span> {t.match.shareX}
          </a>
          <button type="button" onClick={download} className="press inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3.5 text-[13px] hover:bg-white/[0.04]">
            <IconDownload size={15} /> {t.match.download}
          </button>
          <button type="button" onClick={copy} className="press inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-mist hover:text-paper">
            {copied ? <IconCheck size={15} className="text-amber" /> : <IconCopy size={15} />}
            {copied ? t.match.copied : t.match.copy}
          </button>
        </div>
      </div>
    </section>
  );
}
