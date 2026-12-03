"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FILMS } from "@/data/films";
import { genreLabel } from "@/data/taxonomy";
import { computeCompatibility, suggestFirstDateFilm, type DateFilmReason } from "@/lib/compatibility";
import { describeHighlight } from "@/lib/highlights";
import { useI18n } from "@/lib/i18n";
import { canvasToBlob, renderShareCard } from "@/lib/share-card";
import type { Match, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FitText } from "../ui/FitText";
import { FilmButton } from "../dossier/FilmButton";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { FilmRating, filmCaption, Logo, Mono } from "../ui/primitives";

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
  const why = useMemo(() => computeCompatibility(me, them).highlights[0], [me, them]);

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
      className="fixed inset-0 z-50 overflow-y-auto bg-ink"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.16 } }}
      transition={{ duration: 0.2 }}
      role="dialog"
      aria-modal="true"
      aria-label={t.match.title}
    >
      <header className="sticky top-0 z-10 flex h-14 items-stretch justify-between border-b border-line bg-ink sm:h-16">
        <span className="flex items-center px-4 sm:px-5">
          <Logo className="text-[1.7rem]" />
        </span>
        <p className="mono hidden items-center sm:flex">{t.match.eyebrow}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="cell-btn flex items-center border-l border-line px-5 font-mono text-[12px] tracking-[0.08em] text-paper uppercase hover:bg-card"
        >
          <span>[ ESC ]</span>
        </button>
      </header>

      <section className="border-b border-line px-4 py-5 sm:px-5">
        <FitText as="h1" className="text-paper">
          {t.match.title}
        </FitText>
        <p className="mono mt-3">{match.via === "super" ? t.match.viaSuper(them.displayName) : t.match.subtitle(them.displayName)}</p>
      </section>

      {/* The two of you */}
      <section className="grid grid-cols-2 border-b border-line">
        {[me, them].map((p, i) => (
          <motion.figure
            key={p.id}
            className={cn("p-3 sm:p-5", i === 0 && "border-r border-line")}
            initial={{ opacity: 0, x: i === 0 ? -32 : 32 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.34, ease: EASE }}
          >
            <div className="relative aspect-[4/5] sm:aspect-[16/11]">
              <Portrait person={p} ratio={0.69} sizes="50vw" />
              <span className="pointer-events-none absolute inset-0 media-edge" aria-hidden />
            </div>
            <figcaption className="mono mt-3 truncate text-[11px] text-paper sm:text-[13px]">
              {String(i + 1).padStart(2, "0")} / {i === 0 ? `${t.match.you} · ${p.displayName}` : `${p.displayName}, ${p.age}`}
            </figcaption>
          </motion.figure>
        ))}
      </section>

      {/* Score band */}
      <motion.section
        className="flex flex-col gap-2 border-b border-line bg-cobalt px-4 py-4 text-white sm:flex-row sm:items-center sm:justify-between sm:px-5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.12, duration: 0.25 }}
      >
        <p className="display text-[3.2rem] tabular-nums sm:text-[4.4rem]">
          {t.common.percent(match.score)} {t.card.match}
        </p>
        {why && <p className="max-w-md font-mono text-[12px] tracking-[0.04em] uppercase sm:text-right">{describeHighlight(why, t, locale)}</p>}
      </motion.section>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.18, duration: 0.25 }}>
        {/* Both Four Favorites */}
        <section className="grid border-b border-line md:grid-cols-2">
          {[me, them].map((p, i) => (
            <div key={p.id} className={cn("px-4 py-4 sm:px-5", i === 0 && "border-b border-line md:border-r md:border-b-0")}>
              <Mono as="h3">
                {i === 0 ? t.match.you : p.displayName.split(" ")[0]}{" // "}{t.card.fourFavorites}
              </Mono>
              <ul className="mt-3 grid grid-cols-4 gap-2.5">
                {p.favorites.map((f) => (
                  <li key={f.id}>
                    <FilmButton film={f}>
                      <Poster film={f} sizes="(min-width: 768px) 11vw, 22vw" />
                    </FilmButton>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* The plan */}
        <section className="grid border-b border-line md:grid-cols-2">
          {dateFilm && (
            <div className="border-b border-line px-4 py-4 sm:px-5 md:border-r md:border-b-0">
              <Mono as="h3">{t.match.firstDate}</Mono>
              <div className="mt-3 flex gap-4">
                <Poster film={dateFilm.film} className="w-24 sm:w-28" sizes="112px" />
                <div className="min-w-0">
                  <p className="display text-[2.1rem] text-paper">{dateFilm.film.title}</p>
                  <p className="mono mt-1.5">
                    {filmCaption(dateFilm.film)}
                    {dateFilm.film.runtime ? ` · ${t.common.minutes(dateFilm.film.runtime)}` : ""}
                  </p>
                  <FilmRating film={dateFilm.film} className="mt-1 text-[12px] text-paper" />
                  <p className="mt-3 text-[14.5px] leading-relaxed text-paper/85">{reasonText(dateFilm.reason)}</p>
                </div>
              </div>
            </div>
          )}
          <SharePanel me={me} them={them} score={match.score} />
        </section>

        {/* Actions: two architectural cells */}
        <section className="grid h-16 grid-cols-2 sm:h-20">
          <button
            type="button"
            onClick={onClose}
            className="cell-btn flex items-center justify-center border-r border-line font-mono text-[12px] tracking-[0.08em] text-paper uppercase hover:bg-card sm:text-[15px]"
          >
            <span>[ {t.match.keepSwiping} ]</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push(`/matches/${match.id}`);
            }}
            className="cell-btn flex items-center justify-center bg-cobalt text-white hover:bg-cobalt-hover"
          >
            <span className="display text-[1.6rem] sm:text-[2.2rem]">
              {t.match.startChat} <span aria-hidden>→</span>
            </span>
          </button>
        </section>
      </motion.div>
    </motion.div>
  );
}

function SharePanel({ me, them, score }: { me: Profile; them: Profile; score: number }) {
  const { t } = useI18n();
  const [preview, setPreview] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const shareText = t.match.shareText(me.displayName, them.displayName, score);
  const input = useMemo(
    () => ({ me, them, score, title: t.match.title, youLabel: t.match.you, footer: t.card.match, percent: t.common.percent(score), fourLabel: t.card.fourFavorites }),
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

  const action = "cell-btn flex h-11 items-center justify-center border border-line px-3 font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card";

  return (
    <div className="px-4 py-4 sm:px-5">
      <Mono as="h3">{t.match.shareTitle}</Mono>
      <div className="mt-3 flex gap-4">
        <div className="relative aspect-[4/5] w-28 shrink-0 self-start border border-line bg-card sm:w-32">
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element -- generated data URL
            <img src={preview} alt={t.match.shareTitle} className="h-full w-full object-cover" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="line-clamp-3 text-[14px] leading-relaxed text-mist">{shareText}</p>
          <div className="mt-auto grid grid-cols-3 pt-4">
            <a href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className={action}>
              <span>𝕏</span>
            </a>
            <button type="button" onClick={download} className={cn(action, "-ml-px")}>
              <span>{t.match.download}</span>
            </button>
            <button type="button" onClick={copy} className={cn(action, "-ml-px")}>
              <span>{copied ? t.match.copied : t.match.copy}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
