"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { computeCompatibility, type Compatibility } from "./compatibility";
import { openerFor, simulateReply, typingDelay } from "./conversation";
import { useI18n } from "./i18n";
import { createRepository, type MeetboxdRepository } from "./services";
import { lastUndoable } from "./swipes";
import { DEFAULT_FILTERS, type Film, type Filters, type Match, type Message, type Profile, type ScreeningInvite, type Snapshot, type Swipe, type SwipeAction } from "./types";
import { filmKey, hash, newId } from "./utils";

interface StoreValue extends Snapshot {
  ready: boolean;
  backend: MeetboxdRepository["kind"];
  simulated: boolean;
  candidates: Profile[];
  typing: Record<string, boolean>;
  compat: (profileId: string) => Compatibility | null;
  profileById: (id: string) => Profile | undefined;
  unreadFor: (matchId: string) => number;
  totalUnread: number;
  saveProfile: (p: Profile) => Promise<void>;
  /** Add or remove a film from your watchlist (max 8, newest first). Returns true when it is now on it. */
  toggleWatchlist: (film: Film) => Promise<boolean>;
  /** Make a film your Double Feature pick (keeps the note when it's the same film). */
  setDoubleFeature: (film: Film, note?: string) => Promise<void>;
  swipe: (profileId: string, action: SwipeAction) => Promise<Match | null>;
  sendText: (matchId: string, text: string) => void;
  sendFilm: (matchId: string, film: Film, note?: string) => void;
  sendInvite: (matchId: string, invite: ScreeningInvite) => void;
  /** Accept (or un-accept) a screening invite. */
  setInviteStatus: (messageId: string, status: ScreeningInvite["status"]) => void;
  unmatch: (matchId: string) => Promise<void>;
  markRead: (matchId: string) => void;
  setFilters: (f: Filters) => void;
  resetSwipes: (scope: "all" | "passes") => Promise<void>;
  /** The swipe Undo would revert, or null when there's none (or it made a match). */
  undoable: Swipe | null;
  /** Revert the last swipe if it didn't make a match. Resolves to the profile id brought back. */
  undoLastSwipe: () => Promise<string | null>;
  clearAll: () => Promise<void>;
  /** Restore a JSON backup (`lib/backup.ts`). */
  restore: (snapshot: Snapshot) => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

const EMPTY: Snapshot = { profile: null, swipes: [], matches: [], messages: [], filters: DEFAULT_FILTERS };

export function StoreProvider({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const [repo, setRepo] = useState<MeetboxdRepository | null>(null);
  const [state, setState] = useState<Snapshot>(EMPTY);
  const [candidates, setCandidates] = useState<Profile[]>([]);
  const [ready, setReady] = useState(false);
  const [typing, setTyping] = useState<Record<string, boolean>>({});

  // Refs let timers read the latest state without re-subscribing.
  const stateRef = useRef(state);
  const localeRef = useRef(locale);
  const candidatesRef = useRef(candidates);
  useEffect(() => {
    stateRef.current = state;
    localeRef.current = locale;
    candidatesRef.current = candidates;
  });
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const later = useCallback((ms: number, fn: () => void) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const pending = timers.current;
    (async () => {
      const r = await createRepository();
      const [snap, cands] = await Promise.all([r.load(), r.listCandidates()]);
      if (cancelled) return;
      setRepo(r);
      setState(snap);
      setCandidates(cands);
      setReady(true);
    })().catch((err) => {
      console.error("[meetboxd] failed to load data", err);
      setRepo(null);
      setReady(true);
    });
    return () => {
      cancelled = true;
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  // Live changes from a real backend: messages, accepted invites, new matches, unmatches.
  useEffect(() => {
    if (!repo?.subscribe) return;
    return repo.subscribe({
      onMessage: (m) => setState((s) => (s.messages.some((x) => x.id === m.id) ? s : { ...s, messages: [...s.messages, m] })),
      onMessageUpdate: (m) => setState((s) => ({ ...s, messages: s.messages.map((x) => (x.id === m.id ? { ...x, invite: m.invite, text: m.text } : x)) })),
      onMatch: (m) => setState((s) => (s.matches.some((x) => x.id === m.id) ? s : { ...s, matches: [...s.matches, m] })),
      onMatchRemoved: (id) => setState((s) => ({ ...s, matches: s.matches.filter((x) => x.id !== id), messages: s.messages.filter((x) => x.matchId !== id) })),
    });
  }, [repo]);

  const profileById = useCallback((id: string) => candidates.find((c) => c.id === id), [candidates]);

  const compatMap = useMemo(() => {
    const me = state.profile;
    const map = new Map<string, Compatibility>();
    if (me) for (const c of candidates) map.set(c.id, computeCompatibility(me, c));
    return map;
  }, [state.profile, candidates]);

  const compat = useCallback((profileId: string) => compatMap.get(profileId) ?? null, [compatMap]);

  const unreadFor = useCallback(
    (matchId: string) => {
      const match = state.matches.find((m) => m.id === matchId);
      if (!match) return 0;
      return state.messages.filter((m) => m.matchId === matchId && m.from === "them" && m.at > match.lastReadAt).length;
    },
    [state.matches, state.messages],
  );

  const totalUnread = useMemo(() => state.matches.reduce((n, m) => n + unreadFor(m.id), 0), [state.matches, unreadFor]);

  // -- message plumbing ------------------------------------------------------

  const appendMessage = useCallback(
    (m: Message) => {
      // A simulated reply can land after an unmatch: drop it.
      if (!stateRef.current.matches.some((x) => x.id === m.matchId)) return;
      setState((s) => ({ ...s, messages: [...s.messages, m] }));
      void repo?.sendMessage(m);
    },
    [repo],
  );

  const setInviteStatus = useCallback(
    (messageId: string, status: ScreeningInvite["status"]) => {
      const msg = stateRef.current.messages.find((m) => m.id === messageId);
      if (!msg?.invite) return;
      const invite = { ...msg.invite, status };
      setState((s) => ({ ...s, messages: s.messages.map((m) => (m.id === messageId ? { ...m, invite } : m)) }));
      void repo?.updateInvite(messageId, invite);
    },
    [repo],
  );

  /** Demo mode: the match "types" and answers like a real person would. */
  const scheduleReply = useCallback(
    (matchId: string) => {
      if (!repo?.simulated) return;
      const match = stateRef.current.matches.find((m) => m.id === matchId);
      const them = match && candidatesRef.current.find((c) => c.id === match.profileId);
      if (!match || !them) return;
      later(700 + (hash(matchId + stateRef.current.messages.length) % 900), () => {
        setTyping((t) => ({ ...t, [matchId]: true }));
        const history = stateRef.current.messages.filter((m) => m.matchId === matchId);
        const drafts = simulateReply(them, history, localeRef.current);
        let delay = 0;
        drafts.forEach((d, i) => {
          delay += typingDelay(d.text);
          later(delay, () => {
            appendMessage({ id: newId(), matchId, from: "them", kind: d.kind, text: d.text, film: d.film, invite: d.invite, at: new Date().toISOString() });
            if (d.acceptsInvite) setInviteStatus(d.acceptsInvite, "accepted");
            if (i === drafts.length - 1) setTyping((t) => ({ ...t, [matchId]: false }));
          });
        });
      });
    },
    [repo, later, appendMessage, setInviteStatus],
  );

  const sendText = useCallback(
    (matchId: string, text: string) => {
      const body = text.trim();
      if (!body) return;
      appendMessage({ id: newId(), matchId, from: "me", kind: "text", text: body, at: new Date().toISOString() });
      scheduleReply(matchId);
    },
    [appendMessage, scheduleReply],
  );

  const sendFilm = useCallback(
    (matchId: string, film: Film, note?: string) => {
      appendMessage({ id: newId(), matchId, from: "me", kind: "film", film, text: note?.trim() || undefined, at: new Date().toISOString() });
      scheduleReply(matchId);
    },
    [appendMessage, scheduleReply],
  );

  const sendInvite = useCallback(
    (matchId: string, invite: ScreeningInvite) => {
      appendMessage({ id: newId(), matchId, from: "me", kind: "invite", invite: { ...invite, status: "pending" }, at: new Date().toISOString() });
      scheduleReply(matchId);
    },
    [appendMessage, scheduleReply],
  );

  const unmatch = useCallback(
    async (matchId: string) => {
      setState((s) => ({ ...s, matches: s.matches.filter((m) => m.id !== matchId), messages: s.messages.filter((m) => m.matchId !== matchId) }));
      setTyping((t) => ({ ...t, [matchId]: false }));
      await repo?.unmatch(matchId);
    },
    [repo],
  );

  const markRead = useCallback(
    (matchId: string) => {
      const at = new Date().toISOString();
      setState((s) => ({ ...s, matches: s.matches.map((m) => (m.id === matchId ? { ...m, lastReadAt: at } : m)) }));
      void repo?.markRead(matchId, at);
    },
    [repo],
  );

  // -- swiping ---------------------------------------------------------------

  const swipe = useCallback(
    async (profileId: string, action: SwipeAction) => {
      const me = stateRef.current.profile;
      const them = candidatesRef.current.find((c) => c.id === profileId);
      if (!repo || !me || !them) return null;
      const at = new Date().toISOString();
      const score = computeCompatibility(me, them).score;
      setState((s) => ({ ...s, swipes: [...s.swipes.filter((x) => x.profileId !== profileId), { profileId, action, at }] }));
      const match = await repo.recordSwipe({ profileId, action, at }, { me, them, score });
      if (match) {
        const withScore = { ...match, score: match.score || score };
        setState((s) => ({ ...s, matches: [...s.matches.filter((m) => m.id !== withScore.id), withScore] }));
        // Some matches break the ice themselves a little later.
        if (repo.simulated && hash(me.username + them.id) % 2 === 0) {
          later(9000 + (hash(them.id) % 6000), () => {
            if (stateRef.current.messages.some((m) => m.matchId === withScore.id)) return;
            setTyping((t) => ({ ...t, [withScore.id]: true }));
            const text = openerFor(them, me, localeRef.current);
            later(typingDelay(text), () => {
              appendMessage({ id: newId(), matchId: withScore.id, from: "them", kind: "text", text, at: new Date().toISOString() });
              setTyping((t) => ({ ...t, [withScore.id]: false }));
            });
          });
        }
        return withScore;
      }
      return null;
    },
    [repo, later, appendMessage],
  );

  // -- profile & settings ------------------------------------------------------

  const saveProfile = useCallback(
    async (p: Profile) => {
      setState((s) => ({ ...s, profile: p }));
      if (repo) {
        const saved = await repo.saveProfile(p);
        setState((s) => ({ ...s, profile: saved }));
      }
    },
    [repo],
  );

  const toggleWatchlist = useCallback(
    async (film: Film) => {
      const me = stateRef.current.profile;
      if (!me) return false;
      const list = me.watchlist ?? [];
      const on = list.some((f) => filmKey(f) === filmKey(film));
      const watchlist = on ? list.filter((f) => filmKey(f) !== filmKey(film)) : [film, ...list].slice(0, 8);
      await saveProfile({ ...me, watchlist });
      return !on;
    },
    [saveProfile],
  );

  const setDoubleFeature = useCallback(
    async (film: Film, note?: string) => {
      const me = stateRef.current.profile;
      if (!me) return;
      const same = me.doubleFeature && filmKey(me.doubleFeature.film) === filmKey(film);
      await saveProfile({ ...me, doubleFeature: { film, note: note ?? (same ? me.doubleFeature!.note : undefined) } });
    },
    [saveProfile],
  );

  const setFilters = useCallback(
    (filters: Filters) => {
      setState((s) => ({ ...s, filters }));
      void repo?.saveFilters(filters);
    },
    [repo],
  );

  const resetSwipes = useCallback(
    async (scope: "all" | "passes") => {
      setState((s) => ({ ...s, swipes: scope === "all" ? [] : s.swipes.filter((x) => x.action !== "pass") }));
      await repo?.resetSwipes(scope);
    },
    [repo],
  );

  const undoable = useMemo(() => lastUndoable(state.swipes, state.matches), [state.swipes, state.matches]);

  const undoLastSwipe = useCallback(async () => {
    const last = lastUndoable(stateRef.current.swipes, stateRef.current.matches);
    if (!last) return null;
    setState((s) => ({ ...s, swipes: s.swipes.filter((x) => x.profileId !== last.profileId) }));
    await repo?.undoSwipe(last.profileId);
    return last.profileId;
  }, [repo]);

  const clearAll = useCallback(async () => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
    setTyping({});
    setState(EMPTY);
    await repo?.clearAll();
  }, [repo]);

  const restore = useCallback(
    async (snapshot: Snapshot) => {
      timers.current.forEach(clearTimeout);
      timers.current.clear();
      setTyping({});
      const next = repo ? await repo.restore(snapshot) : snapshot;
      setState(next);
    },
    [repo],
  );

  // A real backend may not store a score on the match row; fill it from the engine.
  const matches = useMemo(
    () => state.matches.map((m) => (m.score ? m : { ...m, score: compatMap.get(m.profileId)?.score ?? 0 })),
    [state.matches, compatMap],
  );

  const value: StoreValue = {
    ...state,
    matches,
    ready,
    backend: repo?.kind ?? "local",
    simulated: repo?.simulated ?? true,
    candidates,
    typing,
    compat,
    profileById,
    unreadFor,
    totalUnread,
    saveProfile,
    toggleWatchlist,
    setDoubleFeature,
    swipe,
    sendText,
    sendFilm,
    sendInvite,
    setInviteStatus,
    unmatch,
    markRead,
    setFilters,
    resetSwipes,
    undoable,
    undoLastSwipe,
    clearAll,
    restore,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
