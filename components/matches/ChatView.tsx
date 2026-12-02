"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FILMS } from "@/data/films";
import { suggestFirstDateFilm } from "@/lib/compatibility";
import { buildIcebreakers } from "@/lib/conversation";
import { describeHighlight } from "@/lib/highlights";
import { formatClock, formatRelative, useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import type { Film, Message } from "@/lib/types";
import { cn, filmKey, uniqueBy } from "@/lib/utils";
import { ProfileDetail } from "../discover/ProfileDetail";
import { FilmPicker } from "../onboarding/FilmPicker";
import { IconArrowLeft, IconChat, IconSend, IconSpark, IconTicket } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { Sheet } from "../ui/Sheet";
import { Avatar, Button, scoreTone } from "../ui/primitives";

export function NoConversation() {
  const { t } = useI18n();
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full border border-line text-mist">
        <IconChat size={26} />
      </span>
      <h2 className="mt-6 font-serif text-[2rem] italic">{t.matches.selectTitle}</h2>
      <p className="mt-2 max-w-xs text-[14px] text-mist">{t.matches.selectBody}</p>
    </div>
  );
}

export function ChatView({ matchId }: { matchId: string }) {
  const { t, locale } = useI18n();
  const { matches, messages, profile: me, profileById, compat, typing, sendText, sendFilm, markRead, simulated } = useStore();
  const match = matches.find((m) => m.id === matchId);
  const them = match ? profileById(match.profileId) : undefined;
  const thread = useMemo(() => messages.filter((m) => m.matchId === matchId), [messages, matchId]);
  const c = them ? compat(them.id) : null;

  const [text, setText] = useState("");
  const [showIcebreakers, setShowIcebreakers] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [filmOpen, setFilmOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const isTyping = Boolean(typing[matchId]);

  const icebreakers = me && them ? buildIcebreakers(me, them, locale, c ?? undefined) : [];

  // Read receipts: anything visible while the chat is open counts as read.
  useEffect(() => {
    if (match) markRead(matchId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-mark when new messages arrive
  }, [thread.length, matchId]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [thread.length, isTyping]);

  if (!match || !them || !me) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
        <p className="text-mist">{t.chat.notFound}</p>
        <Link href="/matches">
          <Button variant="ghost">{t.chat.back}</Button>
        </Link>
      </div>
    );
  }

  const submit = () => {
    if (!text.trim()) return;
    sendText(matchId, text);
    setText("");
    setShowIcebreakers(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-3 lg:h-20 lg:px-7">
        <Link href="/matches" className="grid h-10 w-10 place-items-center rounded-full text-mist hover:text-paper lg:hidden" aria-label={t.chat.back}>
          <IconArrowLeft />
        </Link>
        <button type="button" onClick={() => setProfileOpen(true)} className="flex min-w-0 items-center gap-3 text-left">
          <Avatar profile={them} size={42} />
          <span className="min-w-0">
            <span className="flex items-baseline gap-2">
              <span className="truncate font-serif text-[1.45rem] leading-none">{them.displayName}</span>
              <span className="text-[12px] font-semibold tabular-nums" style={{ color: scoreTone(match.score) }}>
                {match.score}%
              </span>
            </span>
            <span className="block truncate text-[12px] text-mist">{isTyping ? <span className="text-green">{t.matches.typing}</span> : t.common.viewProfile}</span>
          </span>
        </button>
      </header>

      {/* Messages */}
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 lg:px-8">
        <div className="mx-auto flex max-w-2xl flex-col gap-1.5">
          <MatchIntro them={them} matchedAt={match.createdAt} highlight={c?.highlights[0] ? describeHighlight(c.highlights[0], t, locale) : null} />
          {thread.map((m, i) => (
            <Bubble key={m.id} message={m} first={i === 0 || thread[i - 1]!.from !== m.from} />
          ))}
          <AnimatePresence>{isTyping && <TypingBubble key="typing" />}</AnimatePresence>
        </div>
      </div>

      {/* Icebreakers */}
      <AnimatePresence initial={false}>
        {showIcebreakers && icebreakers.length > 0 && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="shrink-0 overflow-hidden">
            <div className="mx-auto max-w-2xl px-4 pt-2 lg:px-8">
              <p className="eyebrow mb-2 flex items-center gap-1.5 text-green!">
                <IconSpark size={13} /> {t.chat.icebreakers} <span className="font-normal tracking-normal normal-case text-dim">· {t.chat.icebreakersHint}</span>
              </p>
            </div>
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2 lg:px-8">
              {icebreakers.map((ib) => (
                <button
                  key={ib}
                  type="button"
                  onClick={() => {
                    sendText(matchId, ib);
                    setShowIcebreakers(false);
                  }}
                  className="max-w-[280px] shrink-0 rounded-2xl border border-line bg-card px-3.5 py-2.5 text-left text-[13px] leading-snug text-paper/90 transition-colors hover:border-green/40"
                >
                  {ib}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <div className="shrink-0 border-t border-line px-3 py-3 lg:px-8">
        <form
          className="mx-auto flex max-w-2xl items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <button
            type="button"
            onClick={() => setFilmOpen(true)}
            aria-label={t.chat.sendFilm}
            title={t.chat.sendFilm}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-blue/40 text-blue transition-colors hover:bg-blue/10"
          >
            <IconTicket size={19} />
          </button>
          <button
            type="button"
            onClick={() => setShowIcebreakers((s) => !s)}
            aria-label={t.chat.icebreakers}
            aria-pressed={showIcebreakers}
            title={t.chat.icebreakers}
            className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full border transition-colors", showIcebreakers ? "border-green/50 text-green" : "border-line text-mist hover:text-paper")}
          >
            <IconSpark size={18} />
          </button>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder={t.chat.placeholder}
            aria-label={t.chat.placeholder}
            className="field max-h-32 min-h-11 flex-1 resize-none rounded-[1.4rem] py-2.5 leading-snug"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label={t.chat.send}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-orange text-ink transition-[opacity,transform] active:scale-95 disabled:opacity-30"
          >
            <IconSend size={18} />
          </button>
        </form>
        {simulated && <p className="mx-auto mt-2 max-w-2xl text-center text-[10.5px] text-dim">{t.chat.demo}</p>}
      </div>

      <Sheet open={profileOpen} onClose={() => setProfileOpen(false)} wide>
        <ProfileDetail profile={them} compat={c} />
      </Sheet>
      <FilmSendSheet
        open={filmOpen}
        onClose={() => setFilmOpen(false)}
        suggestions={uniqueBy(
          [suggestFirstDateFilm(me, them, FILMS)?.film, them.doubleFeature?.film, ...them.favorites].filter((f): f is Film => Boolean(f)),
          filmKey,
        )}
        onSend={(film, note) => {
          sendFilm(matchId, film, note);
          setFilmOpen(false);
          setShowIcebreakers(false);
        }}
      />
    </div>
  );
}

function MatchIntro({ them, matchedAt, highlight }: { them: { displayName: string; favorites: Film[] }; matchedAt: string; highlight: string | null }) {
  const { t, locale } = useI18n();
  return (
    <div className="mb-6 flex flex-col items-center text-center">
      <div className="flex gap-1.5">
        {them.favorites.map((f) => (
          <Poster key={f.id} film={f} className="w-11" rounded="rounded" />
        ))}
      </div>
      <p className="mt-4 text-[12px] text-dim">{t.chat.matchedOn(formatRelative(matchedAt, locale))}</p>
      {highlight && <p className="mt-1 max-w-sm text-[13px] text-mist">{highlight}</p>}
    </div>
  );
}

function Bubble({ message, first }: { message: Message; first: boolean }) {
  const { t, locale } = useI18n();
  const mine = message.from === "me";
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className={cn("flex flex-col", mine ? "items-end" : "items-start", first && "mt-3")}
    >
      {message.kind === "film" && message.film ? (
        <div className={cn("w-[250px] overflow-hidden rounded-2xl border", mine ? "border-orange/30 bg-orange/[0.06]" : "border-line bg-card")}>
          <div className="flex gap-3 p-3">
            <Poster film={message.film} className="w-[72px] shrink-0" rounded="rounded-md" />
            <div className="min-w-0 pt-0.5">
              <p className="eyebrow flex items-center gap-1 text-[9.5px]! text-blue!">
                <IconTicket size={11} /> Film
              </p>
              <p className="mt-1 font-serif text-[1.25rem] leading-tight">{message.film.title}</p>
              <p className="mt-1 text-[12px] text-mist tabular-nums">{message.film.year}</p>
              {message.film.director && <p className="truncate text-[12px] text-mist">{t.common.dir} {message.film.director}</p>}
            </div>
          </div>
          {message.text && <p className="border-t border-line px-3.5 py-2.5 text-[13.5px] leading-snug">{message.text}</p>}
        </div>
      ) : (
        <div
          className={cn(
            "max-w-[78%] px-4 py-2.5 text-[14.5px] leading-snug whitespace-pre-wrap",
            mine ? "rounded-[1.25rem] rounded-br-md bg-paper text-ink" : "rounded-[1.25rem] rounded-bl-md border border-line bg-card text-paper",
          )}
        >
          {message.text}
        </div>
      )}
      <span className="mt-1 px-1 text-[10px] text-dim tabular-nums">{formatClock(message.at, locale)}</span>
    </motion.div>
  );
}

function TypingBubble() {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} className="mt-3 flex">
      <div className="flex items-center gap-1 rounded-[1.25rem] rounded-bl-md border border-line bg-card px-4 py-3.5" aria-label="typing">
        {[0, 1, 2].map((i) => (
          <span key={i} className="typing-dot h-1.5 w-1.5 rounded-full bg-mist" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </motion.div>
  );
}

function FilmSendSheet({ open, onClose, suggestions, onSend }: { open: boolean; onClose: () => void; suggestions: Film[]; onSend: (f: Film, note: string) => void }) {
  const { t } = useI18n();
  const [film, setFilm] = useState<Film | null>(null);
  const [note, setNote] = useState("");
  const close = () => {
    onClose();
    setFilm(null);
    setNote("");
  };
  return (
    <Sheet open={open} onClose={close} wide title={t.chat.filmSheetTitle} subtitle={t.chat.filmSheetSubtitle}>
      {film ? (
        <div className="flex flex-col gap-5">
          <div className="flex gap-4 rounded-2xl border border-line bg-card p-4">
            <Poster film={film} className="w-24 shrink-0" />
            <div className="min-w-0">
              <p className="font-serif text-[1.7rem] leading-tight">{film.title}</p>
              <p className="mt-1 text-[13px] text-mist tabular-nums">
                {film.year}
                {film.director && ` · ${film.director}`}
              </p>
              <button type="button" onClick={() => setFilm(null)} className="mt-3 text-[13px] text-blue hover:underline">
                {t.onboarding.fields.change}
              </button>
            </div>
          </div>
          <input
            className="field"
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 200))}
            placeholder={t.chat.addNote}
            aria-label={t.chat.addNote}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onSend(film, note);
                setFilm(null);
                setNote("");
              }
            }}
            autoFocus
          />
          <Button
            size="lg"
            variant="accent"
            onClick={() => {
              onSend(film, note);
              setFilm(null);
              setNote("");
            }}
          >
            <IconSend size={17} /> {t.chat.send}
          </Button>
        </div>
      ) : (
        <FilmPicker onSelect={setFilm} suggestions={suggestions} suggestionsLabel={t.chat.sharedPicks} />
      )}
    </Sheet>
  );
}
