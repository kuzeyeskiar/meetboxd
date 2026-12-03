"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FILMS } from "@/data/films";
import { suggestFirstDateFilm } from "@/lib/compatibility";
import { buildIcebreakers } from "@/lib/conversation";
import { describeHighlight } from "@/lib/highlights";
import { formatClock, formatRelative, useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { personLang } from "@/lib/locale-text";
import { matchCardInput } from "@/lib/match-card";
import { renderShareCard, saveCanvas } from "@/lib/share-card";
import type { Film, Message, Profile } from "@/lib/types";
import { cn, filmKey, uniqueBy } from "@/lib/utils";
import { ProfileDetail } from "../discover/ProfileDetail";
import { FilmButton } from "../dossier/FilmButton";
import { FilmPicker } from "../onboarding/FilmPicker";
import { IconArrowLeft, IconSend } from "../ui/Icons";
import { Headshot } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { Sheet } from "../ui/Sheet";
import { Button, buttonClass, FilmCaption, FilmRating, FilmTitle, MatchBlock, Mono } from "../ui/primitives";
import { InviteSheet } from "./InviteSheet";
import { ScreeningTicket } from "./ScreeningTicket";

const ENTER = { duration: 0.18, ease: [0.23, 1, 0.32, 1] as const };

/** `/matches/[id]`: reads the id on the client so the page segment stays static. */
export function ChatRoute() {
  const { id } = useParams<{ id: string }>();
  return <ChatView key={id} matchId={id} />;
}

export function NoConversation() {
  const { t } = useI18n();
  return (
    <div className="flex flex-1 flex-col justify-end gap-3 p-5 lg:p-10">
      <Mono>— / {t.matches.selectTitle}</Mono>
      <h2 className="display text-[4rem] text-paper lg:text-[6rem]">{t.matches.selectTitle}</h2>
      <p className="max-w-sm text-[15px] leading-relaxed text-mist">{t.matches.selectBody}</p>
    </div>
  );
}

export function ChatView({ matchId }: { matchId: string }) {
  const { t, locale } = useI18n();
  const { matches, messages, profile: me, profileById, compat, typing, sendText, sendFilm, sendInvite, setInviteStatus, unmatch, markRead, simulated } = useStore();
  const router = useRouter();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [confirmUnmatch, setConfirmUnmatch] = useState(false);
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
      <div className="flex flex-1 flex-col items-start justify-end gap-5 p-5">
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
      <header className="flex h-16 shrink-0 items-stretch border-b border-line">
        <Link href="/matches" className="cell-btn grid w-14 place-items-center border-r border-line text-mist hover:bg-card hover:text-paper lg:hidden" aria-label={t.chat.back}>
          <IconArrowLeft />
        </Link>
        <button type="button" onClick={() => setProfileOpen(true)} className="cell-btn flex min-w-0 flex-1 items-center gap-3 px-3 text-left hover:bg-card sm:px-5">
          <Headshot person={them} size={40} />
          <span className="min-w-0">
            <span lang={personLang(them.displayName)} className="display block truncate text-[1.75rem] text-paper">
              {them.displayName}
            </span>
            <span className="mono block truncate text-[11px]">{isTyping ? <span className="text-paper">{t.matches.typing}</span> : `[ ${t.common.viewProfile} ]`}</span>
          </span>
        </button>
        <div className="hidden items-center border-l border-line px-4 sm:flex">
          <MatchBlock score={match.score} size="sm" />
        </div>
        <button
          type="button"
          onClick={() => setConfirmUnmatch((v) => !v)}
          aria-expanded={confirmUnmatch}
          className={cn("cell-btn flex items-center border-l border-line px-3 font-mono text-[10.5px] tracking-[0.06em] uppercase sm:px-4 sm:text-[11px]", confirmUnmatch ? "bg-card text-paper" : "text-mist hover:bg-card hover:text-paper")}
        >
          <span>
            [ <span className="sm:hidden">{t.chat.unmatchShort}</span>
            <span className="hidden sm:inline">{t.chat.unmatch}</span> ]
          </span>
        </button>
      </header>
      <AnimatePresence initial={false}>
        {confirmUnmatch && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={ENTER} className="shrink-0 border-b border-line" role="alertdialog" aria-label={t.chat.unmatchConfirm}>
            <p className="px-4 py-3 text-[14px] leading-snug text-paper/90 lg:px-8">{t.chat.unmatchBody(them.displayName)}</p>
            <div className="grid grid-cols-2 border-t border-line">
              <button type="button" onClick={() => setConfirmUnmatch(false)} className="cell-btn flex h-12 items-center justify-center font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card">
                <span>[ {t.chat.keep} ]</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await unmatch(matchId);
                  router.replace("/matches");
                }}
                className="cell-btn flex h-12 items-center justify-center border-l border-line bg-paper font-mono text-[11px] tracking-[0.06em] text-ink uppercase hover:bg-white"
              >
                <span>[ {t.chat.unmatchConfirm} ]</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 lg:px-8">
        <div className="mx-auto flex max-w-2xl flex-col gap-1.5">
          <MatchIntro
            them={them}
            matchedAt={match.createdAt}
            highlight={c?.highlights[0] ? describeHighlight(c.highlights[0], t, locale) : null}
            onCard={async () => saveCanvas(await renderShareCard(matchCardInput(me, them, match.score, t, locale)), `meetboxd-${me.username}-x-${them.username}.png`)}
          />
          {thread.map((m, i) => (
            <Bubble
              key={m.id}
              message={m}
              first={i === 0 || thread[i - 1]!.from !== m.from}
              me={me}
              them={them}
              onToggleInvite={() => m.invite && setInviteStatus(m.id, m.invite.status === "accepted" ? "pending" : "accepted")}
            />
          ))}
          <AnimatePresence>{isTyping && <TypingBubble key="typing" />}</AnimatePresence>
        </div>
      </div>

      {/* Icebreakers */}
      <AnimatePresence initial={false}>
        {showIcebreakers && icebreakers.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={ENTER} className="shrink-0 border-t border-line">
            <Mono className="px-4 pt-3 lg:px-8">
              {t.chat.icebreakers}{" // "}{t.chat.icebreakersHint}
            </Mono>
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3 lg:px-8">
              {icebreakers.map((ib) => (
                <button
                  key={ib}
                  type="button"
                  onClick={() => {
                    sendText(matchId, ib);
                    setShowIcebreakers(false);
                  }}
                  className="press max-w-[280px] shrink-0 border border-line bg-card px-3.5 py-2.5 text-left text-[14px] leading-snug text-paper/90 hover:border-cobalt"
                >
                  {ib}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer: one ruled row */}
      <div className="shrink-0 border-t border-line">
        <form
          className="flex items-stretch"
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
            className="cell-btn flex items-center border-r border-line px-3 font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card sm:px-4"
          >
            <span>[ {t.chat.filmCard} ]</span>
          </button>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            aria-label={t.invite.cta}
            title={t.invite.cta}
            className="cell-btn flex items-center border-r border-line px-3 font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card sm:px-4"
          >
            <span>
              [ <span className="sm:hidden">{t.invite.ctaShort}</span>
              <span className="hidden sm:inline">{t.invite.cta}</span> ]
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowIcebreakers((s) => !s)}
            aria-label={t.chat.icebreakers}
            aria-pressed={showIcebreakers}
            title={t.chat.icebreakers}
            className={cn("cell-btn hidden items-center border-r border-line px-4 font-mono text-[11px] tracking-[0.06em] uppercase hover:bg-card sm:flex", showIcebreakers ? "text-paper" : "text-mist")}
          >
            <span>[ {t.chat.ideas} ]</span>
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
            className="max-h-32 min-h-14 flex-1 resize-none bg-ink px-4 py-4 leading-snug text-paper outline-none placeholder:text-dim"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label={t.chat.send}
            className="cell-btn grid w-16 place-items-center bg-cobalt text-white hover:bg-cobalt-hover disabled:bg-card-2 disabled:text-dim"
          >
            <IconSend size={20} weight="fill" />
          </button>
        </form>
        {simulated && <p className="mono border-t border-line px-4 py-2 text-center text-[10.5px] pb-[max(0.5rem,env(safe-area-inset-bottom))]">{t.chat.demo}</p>}
      </div>

      <Sheet open={profileOpen} onClose={() => setProfileOpen(false)} wide bleed label={them.displayName}>
        <ProfileDetail profile={them} compat={c} />
      </Sheet>
      <InviteSheet
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        me={me}
        them={them}
        onSend={(invite) => {
          sendInvite(matchId, invite);
          setInviteOpen(false);
          setShowIcebreakers(false);
        }}
      />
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

function MatchIntro({ them, matchedAt, highlight, onCard }: { them: { displayName: string; favorites: Film[] }; matchedAt: string; highlight: string | null; onCard: () => void }) {
  const { t, locale } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <div className="relative mb-8 border border-line p-4">
      <Mono className="sm:pr-48">
        {t.chat.matchedOn(formatRelative(matchedAt, locale))}
        {highlight && <span className="text-paper">{" // "}{highlight}</span>}
      </Mono>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:w-2/3">
        {them.favorites.map((f) => (
          <FilmButton key={f.id} film={f}>
            <Poster film={f} sizes="96px" />
          </FilmButton>
        ))}
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onCard();
          } finally {
            setBusy(false);
          }
        }}
        className="press mt-3 inline-flex h-10 items-center border border-line px-3 font-mono text-[10.5px] tracking-[0.06em] text-paper uppercase hover:border-line-strong hover:bg-card disabled:opacity-50 sm:absolute sm:top-3 sm:right-3 sm:mt-0"
      >
        [ {t.chat.matchCard} ]
      </button>
    </div>
  );
}

function Bubble({ message, first, me, them, onToggleInvite }: { message: Message; first: boolean; me: Profile; them: Profile; onToggleInvite: () => void }) {
  const { locale } = useI18n();
  const mine = message.from === "me";
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={ENTER} className={cn("flex flex-col", mine ? "items-end" : "items-start", first && "mt-3")}>
      {message.kind === "invite" && message.invite ? (
        <ScreeningTicket message={message} me={me} them={them} onToggleAccept={onToggleInvite} />
      ) : message.kind === "film" && message.film ? (
        <FilmCard film={message.film} note={message.text} mine={mine} />
      ) : (
        <div className={cn("max-w-[80%] px-4 py-2.5 text-[15px] leading-snug whitespace-pre-wrap", mine ? "bg-paper text-ink" : "border border-line bg-card text-paper")}>{message.text}</div>
      )}
      <span className="mono mt-1 px-0.5 text-[10px]">{formatClock(message.at, locale)}</span>
    </motion.div>
  );
}

/** A film sent in chat: the real poster, title, director · year, runtime and IMDb rating. */
function FilmCard({ film, note, mine }: { film: Film; note?: string; mine: boolean }) {
  const { t } = useI18n();
  return (
    <div className={cn("w-[290px] border bg-card", mine ? "border-cobalt" : "border-line")}>
      <p className={cn("flex items-center justify-between px-3 py-1.5 font-mono text-[10px] tracking-[0.06em] uppercase", mine ? "bg-cobalt text-white" : "border-b border-line text-mist")}>
        <span>{t.chat.filmCard}</span>
        <FilmRating film={film} />
      </p>
      <FilmButton film={film} className="flex gap-3.5 p-3 hover:bg-card-2">
        <Poster film={film} className="w-[76px]" sizes="76px" />
        <div className="min-w-0 pt-0.5">
          <p className="display text-[1.65rem] text-paper">
            <FilmTitle film={film} />
          </p>
          <p className="mono mt-1.5 text-[11px]"><FilmCaption film={film} /></p>
          {film.runtime ? <p className="mono mt-0.5 text-[11px]">{t.common.minutes(film.runtime)}</p> : null}
        </div>
      </FilmButton>
      {note && <p className="border-t border-line px-3.5 py-2.5 text-[14px] leading-snug text-paper">{note}</p>}
    </div>
  );
}

function TypingBubble() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={ENTER} className="mt-3 flex">
      <div className="flex items-center gap-1 border border-line bg-card px-4 py-3.5" aria-label="typing">
        {[0, 1, 2].map((i) => (
          <span key={i} className="typing-dot h-1.5 w-1.5 bg-mist" style={{ animationDelay: `${i * 0.15}s` }} />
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
              <p className="display text-[2.2rem] text-paper">
                <FilmTitle film={film} />
              </p>
              <p className="mono mt-1.5"><FilmCaption film={film} /></p>
              <FilmRating film={film} className="mt-1 text-[12px] text-paper" />
              <button type="button" onClick={() => setFilm(null)} className="press mt-3 block font-mono text-[12px] tracking-[0.06em] text-paper uppercase underline-offset-4 hover:underline">
                [ {t.onboarding.fields.change} ]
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
            {t.chat.send} <span aria-hidden>→</span>
          </Button>
        </div>
      ) : (
        <FilmPicker onSelect={setFilm} suggestions={suggestions} suggestionsLabel={t.chat.sharedPicks} />
      )}
    </Sheet>
  );
}
