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
import { IconCheck, IconChat, IconCopy, IconDownload, IconTicket, IconX } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { Avatar, Button, ScoreRing } from "../ui/primitives";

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
    return () => window.removeEventListener("keydown", onKey, true);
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
      className="fixed inset-0 z-50 overflow-y-auto bg-ink/95 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      role="dialog"
      aria-modal="true"
      aria-label={t.match.title}
    >
      <div
        className="pointer-events-none fixed inset-0"
        style={{ background: `radial-gradient(60% 50% at 10% 10%, ${me.accent}30, transparent 70%), radial-gradient(60% 50% at 90% 90%, ${them.accent}30, transparent 70%)` }}
        aria-hidden
      />
      <Perforations />
      <button
        type="button"
        onClick={onClose}
        aria-label={t.common.close}
        className="fixed top-5 right-5 z-10 grid h-10 w-10 place-items-center rounded-full border border-line text-mist transition-colors hover:text-paper"
      >
        <IconX />
      </button>

      <div className="relative mx-auto flex min-h-full max-w-5xl flex-col items-center px-5 pt-16 pb-14 sm:px-8">
        <motion.p className="eyebrow text-green!" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          {t.match.eyebrow}
        </motion.p>
        <motion.h1
          className="mt-3 text-center font-serif text-[3.2rem] leading-[0.95] italic sm:text-[5.2rem]"
          initial={{ opacity: 0, scale: 0.92, filter: "blur(8px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ delay: 0.15, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {t.match.title}
        </motion.h1>
        <motion.p className="mt-4 text-center text-mist" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          {match.via === "super" ? t.match.viaSuper(them.displayName) : t.match.subtitle(them.displayName)}
        </motion.p>

        {/* Side-by-side Four Favorites */}
        <div className="mt-10 grid w-full items-center gap-6 md:grid-cols-[1fr_auto_1fr] md:gap-8">
          <Strip profile={me} label={t.match.you} from={-1} />
          <motion.div
            className="flex flex-col items-center gap-2"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7, type: "spring", stiffness: 260, damping: 18 }}
          >
            <ScoreRing score={match.score} size={104} stroke={5} label={t.match.compat} />
            <span className="eyebrow">{t.match.compat}</span>
          </motion.div>
          <Strip profile={them} label={them.displayName} from={1} />
        </div>

        <div className="mt-12 grid w-full gap-5 md:grid-cols-[1.1fr_1fr]">
          {dateFilm && (
            <motion.section
              className="flex gap-5 rounded-3xl border border-line bg-card/80 p-5"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 }}
            >
              <Poster film={dateFilm.film} className="w-28 shrink-0 sm:w-32" />
              <div className="min-w-0">
                <p className="eyebrow flex items-center gap-1.5 text-blue!">
                  <IconTicket size={14} /> {t.match.firstDate}
                </p>
                <h2 className="mt-2 font-serif text-[1.9rem] leading-tight">{dateFilm.film.title}</h2>
                <p className="mt-1 text-sm text-mist tabular-nums">
                  {dateFilm.film.year} · {dateFilm.film.director}
                  {dateFilm.film.runtime ? ` · ${t.common.minutes(dateFilm.film.runtime)}` : ""}
                </p>
                <p className="mt-3 text-[14px] leading-relaxed text-paper/85">{reasonText(dateFilm.reason)}</p>
              </div>
            </motion.section>
          )}
          <SharePanel me={me} them={them} score={match.score} />
        </div>

        <motion.div className="mt-10 flex w-full max-w-md flex-col gap-3 sm:flex-row" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }}>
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
        </motion.div>
      </div>
    </motion.div>
  );
}

function Strip({ profile, label, from }: { profile: Profile; label: string; from: 1 | -1 }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2.5">
        <Avatar profile={profile} size={30} />
        <span className="text-sm font-semibold">{label}</span>
      </div>
      <div className="grid grid-cols-4 gap-2.5">
        {profile.favorites.map((f, i) => (
          <motion.div
            key={f.id}
            initial={{ opacity: 0, x: 60 * from, rotate: 6 * from }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            transition={{ delay: 0.3 + i * 0.08, type: "spring", stiffness: 200, damping: 20 }}
          >
            <Poster film={f} />
          </motion.div>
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
    () => ({ me, them, score, title: t.match.title, youLabel: t.match.you, footer: t.match.compat }),
    [me, them, score, t],
  );

  useEffect(() => {
    let alive = true;
    renderShareCard(input)
      .then((c) => alive && setPreview(c.toDataURL("image/png")))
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
        /* user cancelled — fall through to download */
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
    <motion.section
      className="flex gap-5 rounded-3xl border border-line bg-card/80 p-5"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1 }}
    >
      <div className="aspect-[4/5] w-28 shrink-0 self-start overflow-hidden rounded-xl border border-line bg-ink sm:w-32">
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element -- generated data URL
          <img src={preview} alt={t.match.shareTitle} className="h-full w-full object-cover" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="eyebrow">{t.match.shareTitle}</p>
        <p className="mt-2 line-clamp-3 text-[13px] text-mist">{shareText}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          <a
            href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-3.5 text-[13px] font-semibold text-ink transition hover:bg-white"
          >
            <span className="font-bold">𝕏</span> {t.match.shareX}
          </a>
          <button type="button" onClick={download} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3.5 text-[13px] font-semibold transition hover:bg-white/5">
            <IconDownload size={15} /> {t.match.download}
          </button>
          <button type="button" onClick={copy} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-mist transition hover:text-paper">
            {copied ? <IconCheck size={15} className="text-green" /> : <IconCopy size={15} />}
            {copied ? t.match.copied : t.match.copy}
          </button>
        </div>
      </div>
    </motion.section>
  );
}

function Perforations() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 flex h-6 justify-between gap-4 overflow-hidden px-4 pt-2 opacity-60" aria-hidden>
      {Array.from({ length: 40 }).map((_, i) => (
        <span key={i} className="h-3 w-5 shrink-0 rounded-[3px] bg-white/[0.06]" />
      ))}
    </div>
  );
}
