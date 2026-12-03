"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useParams } from "next/navigation";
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
import { Headshot } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { Sheet } from "../ui/Sheet";
import { Button, buttonClass, FilmRating } from "../ui/primitives";

const SPRING = { type: "spring" as const, stiffness: 520, damping: 38 };

/** `/matches/[id]`: reads the id on the client so the page segment stays static. */
export function ChatRoute() {
  const { id } = useParams<{ id: string }>();
  return <ChatView key={id} matchId={id} />;
}

export function NoConversation() {
  const { t } = useI18n();
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
      <IconChat size={30} weight="light" className="text-dim" />
      <h2 className="mt-5 font-serif text-[2rem] italic">{t.matches.selectTitle}</h2>
      <p className="mt-2 max-w-xs text-[14px] leading-relaxed text-mist">{t.matches.selectBody}</p>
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
        <Link href="/matches" className={buttonClass("ghost")}>
          {t.chat.back}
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
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-line px-2 lg:h-20 lg:px-7">
        <Link href="/matches" className="press grid h-11 w-11 place-items-center rounded-full text-mist hover:text-paper lg:hidden" aria-label={t.chat.back}>
          <IconArrowLeft />
        </Link>
        <button type="button" onClick={() => setProfileOpen(true)} className="press flex min-w-0 items-center gap-3 rounded-xl py-1 pr-2 text-left">
          <Headshot person={them} size={42} />
          <span className="min-w-0">
            <span className="flex items-baseline gap-2">
              <span className="truncate font-serif text-[1.45rem] leading-none">{them.displayName}</span>
              <span className="text-[12px] text-amber tabular-nums">{t.common.percent(match.score)}</span>
            </span>
            <span className="mt-0.5 block truncate text-[12px] text-mist">{isTyping ? <span className="text-amber">{t.matches.typing}</span> : t.common.viewProfile}</span>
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
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="shrink-0"
          >
            <div className="mx-auto max-w-2xl px-4 pt-2 lg:px-8">
              <p className="mb-2 flex items-center gap-1.5 text-[12.5px] text-mist">
                <IconSpark size={13} className="text-amber" /> {t.chat.icebreakers}
                <span className="text-dim">· {t.chat.icebreakersHint}</span>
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
                  className="press max-w-[280px] shrink-0 rounded-2xl border border-line bg-white/[0.025] px-3.5 py-2.5 text-left text-[13.5px] leading-snug text-paper/90 hover:border-amber/40"
                >
                  {ib}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <div className="shrink-0 border-t border-line px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-8">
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
            className="press grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-amber hover:border-amber/40 hover:bg-amber/[0.06]"
          >
            <IconTicket size={19} />
          </button>
          <button
            type="button"
            onClick={() => setShowIcebreakers((s) => !s)}
            aria-label={t.chat.icebreakers}
            aria-pressed={showIcebreakers}
            title={t.chat.icebreakers}
            className={cn("press grid h-11 w-11 shrink-0 place-items-center rounded-full border", showIcebreakers ? "border-amber/40 text-amber" : "border-line text-mist hover:text-paper")}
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
            enterKeyHint="send"
            className="field max-h-32 min-h-11 flex-1 resize-none rounded-[1.4rem] py-2.5 leading-snug"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label={t.chat.send}
            className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-amber text-ink disabled:bg-white/[0.06] disabled:text-dim"
          >
            <IconSend size={18} weight="fill" />
          </button>
        </form>
        {simulated && <p className="mx-auto mt-2 max-w-2xl text-center text-[11px] text-dim">{t.chat.demo}</p>}
      </div>

      <Sheet open={profileOpen} onClose={() => setProfileOpen(false)} wide bleed label={them.displayName}>
        <ProfileDetail profile={them} compat={c} />
      </Sheet>
      <FilmSendSheet
        open={filmOpen}
        onClose={() => setFilmOpen(false)}
        suggestions={uniqueBy([suggestFirstDateFilm(me, them, FILMS)?.film, them.doubleFeature?.film, ...them.favorites].filter((f): f is Film => Boolean(f)), filmKey)}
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
    <div className="mb-8 flex flex-col items-center text-center">
      <div className="flex gap-1.5">
        {them.favorites.map((f) => (
          <Poster key={f.id} film={f} className="w-12" rounded="rounded-[5px]" sizes="48px" />
        ))}
      </div>
      <p className="mt-4 text-[12px] text-dim">{t.chat.matchedOn(formatRelative(matchedAt, locale))}</p>
      {highlight && <p className="mt-1 max-w-sm text-[13.5px] text-paper/80">{highlight}</p>}
    </div>
  );
}

function Bubble({ message, first }: { message: Message; first: boolean }) {
  const { locale } = useI18n();
  const mine = message.from === "me";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING}
      className={cn("flex flex-col", mine ? "items-end" : "items-start", first && "mt-3")}
    >
      {message.kind === "film" && message.film ? (
        <FilmCard film={message.film} note={message.text} mine={mine} />
      ) : (
        <div
          className={cn(
            "max-w-[78%] px-4 py-2.5 text-[15px] leading-snug whitespace-pre-wrap",
            mine ? "rounded-[1.3rem] rounded-br-md bg-paper text-ink" : "rounded-[1.3rem] rounded-bl-md bg-card-2 text-paper",
          )}
        >
          {message.text}
        </div>
      )}
      <span className="mt-1 px-1 text-[10.5px] text-dim tabular-nums">{formatClock(message.at, locale)}</span>
    </motion.div>
  );
}

/** A film sent in chat: the real poster, title, year, director and IMDb rating. */
function FilmCard({ film, note, mine }: { film: Film; note?: string; mine: boolean }) {
  const { t } = useI18n();
  return (
    <div className={cn("w-[264px] overflow-hidden rounded-[1.3rem] bg-card-2", mine ? "rounded-br-md" : "rounded-bl-md")}>
      <div className="flex gap-3.5 p-3">
        <Poster film={film} className="w-[76px]" sizes="76px" />
        <div className="min-w-0 pt-0.5">
          <p className="inline-flex items-center gap-1 text-[11px] text-amber">
            <IconTicket size={12} /> {t.chat.filmCard}
          </p>
          <p className="mt-1 font-serif text-[1.3rem] leading-tight">{film.title}</p>
          <p className="mt-1 text-[12px] text-mist tabular-nums">
            {film.year}
            {film.runtime ? ` · ${t.common.minutes(film.runtime)}` : ""}
          </p>
          {film.director && <p className="truncate text-[12px] text-mist">{film.director}</p>}
          <FilmRating film={film} className="mt-1.5 text-[12.5px] text-paper/85" />
        </div>
      </div>
      {note && <p className="hairline-t px-3.5 py-2.5 text-[14px] leading-snug">{note}</p>}
    </div>
  );
}

function TypingBubble() {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={SPRING} className="mt-3 flex">
      <div className="flex items-center gap-1 rounded-[1.3rem] rounded-bl-md bg-card-2 px-4 py-3.5" aria-label="typing">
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
  const send = () => {
    if (!film) return;
    onSend(film, note);
    setFilm(null);
    setNote("");
  };
  return (
    <Sheet open={open} onClose={close} wide title={t.chat.filmSheetTitle} subtitle={t.chat.filmSheetSubtitle}>
      {film ? (
        <div className="flex flex-col gap-5">
          <div className="flex gap-4">
            <Poster film={film} className="w-24" sizes="96px" />
            <div className="min-w-0">
              <p className="font-serif text-[1.8rem] leading-tight">{film.title}</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[13px] text-mist tabular-nums">
                <span>
                  {film.year}
                  {film.director && ` · ${film.director}`}
                </span>
                <FilmRating film={film} className="text-paper/80" />
              </p>
              <button type="button" onClick={() => setFilm(null)} className="press mt-3 rounded-full text-[13px] text-amber hover:text-paper">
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
                send();
              }
            }}
            autoFocus
          />
          <Button size="lg" variant="accent" onClick={send}>
            <IconSend size={17} weight="fill" /> {t.chat.send}
          </Button>
        </div>
      ) : (
        <FilmPicker onSelect={setFilm} suggestions={suggestions} suggestionsLabel={t.chat.sharedPicks} />
      )}
    </Sheet>
  );
}
