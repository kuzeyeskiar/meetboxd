"use client";

import { AnimatePresence, motion, useMotionValue } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { activeFilterCount, matchesFilters } from "@/lib/filters";
import { isTypingTarget } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { DEFAULT_FILTERS, type Match, type SwipeAction } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LanguageToggle } from "../layout/LanguageToggle";
import { IconHeart, IconInfo, IconRefresh, IconSliders, IconTicket, IconX } from "../ui/Icons";
import { Sheet } from "../ui/Sheet";
import { Button, Logo, MatchPill } from "../ui/primitives";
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

  // Best matches first.
  const deck = useMemo(() => {
    const swiped = new Set(swipes.map((s) => s.profileId));
    return candidates
      .filter((c) => !swiped.has(c.id) && matchesFilters(c, compat(c.id), filters))
      .sort((a, b) => (compat(b.id)?.score ?? 0) - (compat(a.id)?.score ?? 0));
  }, [candidates, swipes, filters, compat]);

  const top = deck[0];
  const next = deck[1];

  // The card underneath has risen into place: reset shared drag progress in the same commit.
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
      if (e.key === " " && top && !match && !filtersOpen) {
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
  }, [top, overlayOpen, match, filtersOpen]);

  const filterCount = activeFilterCount(filters);
  const detailProfile = detailId ? profileById(detailId) : undefined;
  const topCompat = top ? compat(top.id) : null;

  return (
    <div className="flex min-h-0 flex-1">
      {/* Stage */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-4 sm:px-6 lg:h-20 lg:px-10">
          <div className="flex min-w-0 items-baseline gap-3">
            <Logo compact className="self-center lg:hidden" />
            <h1 className="font-serif text-[1.75rem] leading-none lg:text-[2.25rem]">{t.nav.discover}</h1>
            {deck.length > 0 && <span className="hidden text-[13px] text-dim tabular-nums sm:inline">{t.deck.left(deck.length)}</span>}
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle className="lg:hidden" />
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className={cn(
                "press inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-[13px]",
                filterCount ? "border-amber/50 text-paper" : "border-line text-mist hover:border-line-strong hover:text-paper",
              )}
            >
              <IconSliders size={17} />
              <span className="hidden sm:inline">{t.nav.filters}</span>
              {filterCount > 0 && <span className="text-amber tabular-nums">{filterCount}</span>}
            </button>
          </div>
        </header>

        <div className="relative mx-auto flex min-h-0 w-full max-w-[440px] flex-1 flex-col px-3 sm:px-4">
          <motion.div
            className="relative min-h-0 flex-1 lg:max-h-[760px]"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
          >
            {top ? (
              <>
                {next && <BackCard key={`back-${next.id}`} profile={next} compat={compat(next.id)} progress={progress} />}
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
                onResetFilters={() => setFilters(DEFAULT_FILTERS)}
                onRevisit={() => resetSwipes("passes")}
              />
            )}
          </motion.div>

          {/* Action bar: one frosted control, four tactile buttons */}
          <div className={cn("flex shrink-0 justify-center py-3.5 lg:py-6", !top && "invisible")}>
            <div className="glass flex items-center gap-1.5 rounded-full p-1.5">
              <ActionButton label={t.actions.pass} hint="←" onClick={() => topRef.current?.swipe("pass")} size="lg">
                <IconX size={24} weight="regular" className="text-paper/85" />
              </ActionButton>
              <ActionButton label={t.actions.super} hint="↑" onClick={() => topRef.current?.swipe("super")}>
                <IconTicket size={20} weight="regular" className="text-amber/90" />
              </ActionButton>
              <ActionButton label={t.actions.like} hint="→" onClick={() => topRef.current?.swipe("like")} size="lg" emphasis>
                <IconHeart size={25} weight="fill" className="text-amber" />
              </ActionButton>
              <ActionButton label={t.actions.info} hint="Space" onClick={() => top && setDetailId(top.id)}>
                <IconInfo size={21} className="text-paper/70" />
              </ActionButton>
            </div>
          </div>
        </div>
      </section>

      {/* Desktop: why this card */}
      <aside className="hidden w-[360px] shrink-0 flex-col overflow-y-auto border-l border-line px-8 py-9 xl:flex xl:w-[400px]">
        <AnimatePresence mode="popLayout" initial={false}>
          {top && topCompat ? (
            <motion.div
              key={top.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
              className="flex flex-col"
            >
              <p className="kicker">{t.deck.sidebarTitle}</p>
              <div className="mt-3 flex items-end justify-between gap-3">
                <h2 className="font-serif text-[2.1rem] leading-none">{top.displayName.split(" ")[0]}</h2>
                <MatchPill score={topCompat.score} size="sm" />
              </div>
              <h3 className="mt-8 mb-4 text-[13px] font-medium text-paper">{t.detail.why}</h3>
              <HighlightList compat={topCompat} limit={5} />
              <div className="hairline-t mt-8 pt-7">
                <h3 className="mb-4 text-[13px] font-medium text-paper">{t.detail.breakdown}</h3>
                <BreakdownBars compat={topCompat} />
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
        <p className="mt-auto pt-10 text-[12px] leading-relaxed text-dim">{t.shortcuts.hint}</p>
      </aside>

      <FilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} />
      <Sheet open={Boolean(detailProfile)} onClose={() => setDetailId(null)} wide bleed label={detailProfile?.displayName}>
        {detailProfile && <ProfileDetail profile={detailProfile} compat={compat(detailProfile.id)} />}
      </Sheet>
      {profile && <MatchModal match={match} me={profile} them={match ? profileById(match.profileId) : undefined} onClose={() => setMatch(null)} />}
    </div>
  );
}

function ActionButton({
  label,
  hint,
  onClick,
  children,
  size = "md",
  emphasis = false,
}: {
  label: string;
  hint: string;
  onClick: () => void;
  children: ReactNode;
  size?: "md" | "lg";
  emphasis?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={`${label} (${hint})`}
      onClick={onClick}
      className={cn(
        "press grid place-items-center rounded-full border border-white/[0.07] shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]",
        "hover:border-white/[0.12] hover:bg-white/[0.07]",
        size === "lg" ? "h-14 w-14" : "h-12 w-12",
        emphasis ? "bg-amber/[0.12] hover:bg-amber/[0.18]" : "bg-white/[0.035]",
      )}
    >
      {children}
    </button>
  );
}

function EmptyDeck({ hasFilters, hasPasses, onResetFilters, onRevisit }: { hasFilters: boolean; hasPasses: boolean; onResetFilters: () => void; onRevisit: () => void }) {
  const { t } = useI18n();
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
      className="absolute inset-0 flex flex-col items-center justify-center rounded-[1.75rem] bg-card/60 px-8 text-center"
    >
      <p className="font-serif text-[1.1rem] text-mist italic">Fin.</p>
      <h2 className="mt-3 font-serif text-[2.6rem] leading-none">{t.deck.emptyTitle}</h2>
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
