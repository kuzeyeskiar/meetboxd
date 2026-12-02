"use client";

import { AnimatePresence, motion, useMotionValue } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { activeFilterCount, matchesFilters } from "@/lib/filters";
import { isTypingTarget } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import type { Match, SwipeAction } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LanguageToggle } from "../layout/LanguageToggle";
import { IconArrowLeft, IconArrowRight, IconArrowUp, IconHeart, IconInfo, IconRefresh, IconSliders, IconTicket, IconX } from "../ui/Icons";
import { Sheet } from "../ui/Sheet";
import { Button, Label, Logo } from "../ui/primitives";
import { BreakdownBars, HighlightList } from "./CompatBreakdown";
import { FilterSheet } from "./FilterSheet";
import { MatchModal } from "./MatchModal";
import { ProfileDetail } from "./ProfileDetail";
import { BackCard, SwipeCard, type SwipeCardHandle } from "./SwipeCard";

export function DiscoverView() {
  const { t } = useI18n();
  const store = useStore();
  const { candidates, swipes, filters, compat, profile, setFilters, resetSwipes, profileById } = store;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const topRef = useRef<SwipeCardHandle>(null);
  const progress = useMotionValue(0);

  // Order the deck once per data change: best matches first.
  const deck = useMemo(() => {
    const swiped = new Set(swipes.map((s) => s.profileId));
    return candidates
      .filter((c) => !swiped.has(c.id) && matchesFilters(c, compat(c.id), filters))
      .sort((a, b) => (compat(b.id)?.score ?? 0) - (compat(a.id)?.score ?? 0));
  }, [candidates, swipes, filters, compat]);

  const top = deck[0];

  // The card underneath has risen into place; reset the shared drag progress
  // in the same commit that promotes it, so nothing jumps.
  useLayoutEffect(() => {
    progress.set(0);
  }, [top?.id, progress]);
  const overlayOpen = filtersOpen || Boolean(detailId) || Boolean(match);

  const onSwiped = useCallback(
    async (profileId: string, action: SwipeAction) => {
      const m = await store.swipe(profileId, action);
      if (m) setMatch(m);
    },
    [store],
  );

  // Keyboard: ← pass, → like, ↑ Double Feature, Space full profile
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " && top) {
        e.preventDefault();
        setDetailId((id) => (id ? null : top.id));
        return;
      }
      if (overlayOpen || !top) return;
      const map: Record<string, SwipeAction> = { ArrowLeft: "pass", ArrowRight: "like", ArrowUp: "super" };
      const action = map[e.key];
      if (action) {
        e.preventDefault();
        topRef.current?.swipe(action);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [top, overlayOpen]);

  const filterCount = activeFilterCount(filters);
  const detailProfile = detailId ? profileById(detailId) : undefined;
  const topCompat = top ? compat(top.id) : null;

  return (
    <div className="flex min-h-0 flex-1">
      {/* Stage */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-4 sm:px-6 lg:h-20 lg:px-10">
          <div className="flex items-center gap-3">
            <Logo compact className="lg:hidden" />
            <h1 className="font-serif text-[1.7rem] leading-none lg:text-[2.2rem]">{t.nav.discover}</h1>
            {deck.length > 0 && <span className="hidden text-[12px] text-dim tabular-nums sm:inline">{t.deck.left(deck.length)}</span>}
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle className="lg:hidden" />
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
                filterCount ? "border-green/50 text-green" : "border-line text-mist hover:text-paper",
              )}
            >
              <IconSliders size={16} />
              <span className="hidden sm:inline">{t.nav.filters}</span>
              {filterCount > 0 && <span className="tabular-nums">{filterCount}</span>}
            </button>
          </div>
        </header>

        <div className="relative mx-auto flex min-h-0 w-full max-w-[460px] flex-1 flex-col px-3 sm:px-4">
          <motion.div className="relative min-h-0 flex-1 lg:max-h-[780px]" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            {top ? (
              <>
                {deck[2] && <BackCard key={`b2-${deck[2].id}`} profile={deck[2]} compat={compat(deck[2].id)} depth={2} progress={progress} />}
                {deck[1] && <BackCard key={`b1-${deck[1].id}`} profile={deck[1]} compat={compat(deck[1].id)} depth={1} progress={progress} />}
                <SwipeCard
                  key={top.id}
                  ref={topRef}
                  profile={top}
                  compat={topCompat}
                  progress={progress}
                  onMore={() => setDetailId(top.id)}
                  onSwiped={(a) => onSwiped(top.id, a)}
                />
              </>
            ) : (
              <EmptyDeck
                hasFilters={filterCount > 0}
                hasPasses={swipes.some((s) => s.action === "pass")}
                onResetFilters={() => setFilters({ mode: "any", genres: [], minScore: 0, eras: [], vibes: [] })}
                onRevisit={() => resetSwipes("passes")}
              />
            )}
          </motion.div>

          {/* Action bar */}
          <div className={cn("flex shrink-0 items-center justify-center gap-4 py-4 sm:gap-5 lg:py-6", !top && "invisible")}>
            <ActionButton label={t.actions.pass} onClick={() => topRef.current?.swipe("pass")} className="h-15 w-15 text-orange hover:border-orange/60">
              <IconX size={26} strokeWidth={2.2} />
            </ActionButton>
            <ActionButton label={t.actions.super} onClick={() => topRef.current?.swipe("super")} className="h-12 w-12 text-blue hover:border-blue/60">
              <IconTicket size={20} />
            </ActionButton>
            <ActionButton label={t.actions.like} onClick={() => topRef.current?.swipe("like")} className="h-15 w-15 text-green hover:border-green/60">
              <IconHeart size={26} strokeWidth={2} />
            </ActionButton>
            <ActionButton label={t.actions.info} onClick={() => top && setDetailId(top.id)} className="h-12 w-12 text-mist hover:text-paper">
              <IconInfo size={20} />
            </ActionButton>
          </div>
        </div>
      </section>

      {/* Desktop side panel */}
      <aside className="hidden w-[360px] shrink-0 flex-col gap-6 overflow-y-auto border-l border-line px-7 py-8 xl:flex xl:w-[400px]">
        <AnimatePresence mode="wait">
          {top && topCompat ? (
            <motion.div key={top.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="flex flex-col gap-6">
              <div>
                <p className="eyebrow">{t.deck.sidebarTitle}</p>
                <h2 className="mt-2 font-serif text-[2rem] leading-tight">{top.displayName}</h2>
              </div>
              <div className="rounded-2xl border border-line bg-card p-5">
                <Label className="mb-4 text-green!">{t.detail.why}</Label>
                <HighlightList compat={topCompat} limit={5} />
              </div>
              <div className="rounded-2xl border border-line p-5">
                <Label className="mb-4">{t.detail.breakdown}</Label>
                <BreakdownBars compat={topCompat} />
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
        <div className="mt-auto rounded-2xl border border-line p-5">
          <Label className="mb-3">{t.shortcuts.title}</Label>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px] text-mist">
            <Shortcut k={<IconArrowLeft size={14} />} label={t.shortcuts.pass} />
            <Shortcut k={<IconArrowRight size={14} />} label={t.shortcuts.like} />
            <Shortcut k={<IconArrowUp size={14} />} label={t.shortcuts.super} />
            <Shortcut k={<span className="text-[10px] font-bold">SPACE</span>} label={t.shortcuts.info} />
          </ul>
        </div>
      </aside>

      <FilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} />
      <Sheet open={Boolean(detailProfile)} onClose={() => setDetailId(null)} wide>
        {detailProfile && <ProfileDetail profile={detailProfile} compat={compat(detailProfile.id)} />}
      </Sheet>
      {profile && <MatchModal match={match} me={profile} them={match ? profileById(match.profileId) : undefined} onClose={() => setMatch(null)} />}
    </div>
  );
}

function ActionButton({ label, onClick, className, children }: { label: string; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: "spring", stiffness: 500, damping: 22 }}
      className={cn("grid place-items-center rounded-full border border-line-strong bg-card shadow-[0_10px_30px_-10px_rgb(0_0_0/0.6)] transition-colors", className)}
    >
      {children}
    </motion.button>
  );
}

function Shortcut({ k, label }: { k: ReactNode; label: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <kbd className="grid h-7 min-w-7 place-items-center rounded-md border border-line-strong bg-card px-1.5 text-paper">{k}</kbd>
      {label}
    </li>
  );
}

function EmptyDeck({ hasFilters, hasPasses, onResetFilters, onRevisit }: { hasFilters: boolean; hasPasses: boolean; onResetFilters: () => void; onRevisit: () => void }) {
  const { t } = useI18n();
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-line-strong px-8 text-center">
      <p className="eyebrow">FIN.</p>
      <h2 className="mt-3 font-serif text-[2.6rem] leading-none italic">{t.deck.emptyTitle}</h2>
      <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-mist">{t.deck.emptyBody}</p>
      <div className="mt-8 flex flex-col gap-2.5">
        {hasFilters && (
          <Button variant="primary" onClick={onResetFilters}>
            <IconSliders size={16} /> {t.deck.resetFilters}
          </Button>
        )}
        {hasPasses && (
          <Button variant="ghost" onClick={onRevisit}>
            <IconRefresh size={16} /> {t.deck.revisitPasses}
          </Button>
        )}
      </div>
    </motion.div>
  );
}
