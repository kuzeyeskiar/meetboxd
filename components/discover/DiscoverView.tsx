"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue, type PanInfo } from "framer-motion";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useChrome, useDeck } from "@/lib/chrome";
import { useDossier } from "@/lib/dossier";
import { activeFilterCount } from "@/lib/filters";
import { isTypingTarget } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { DEFAULT_FILTERS, type Match, type Profile, type SwipeAction } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/primitives";
import { Dossier } from "./Dossier";
import { FilterSheet } from "./FilterSheet";
import { MatchModal } from "./MatchModal";
import { ProfileDetail } from "./ProfileDetail";

const DISTANCE = 120; // px past which a release commits
const VELOCITY = 600; // px/s flick that commits regardless of distance
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

interface DossierHandle {
  decide: (action: SwipeAction) => void;
}

export function DiscoverView() {
  const store = useStore();
  const { swipes, filters, compat, profile, setFilters, resetSwipes, profileById } = store;
  const { filtersOpen, setFiltersOpen } = useChrome();
  const deck = useDeck();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const topRef = useRef<DossierHandle>(null);
  const progress = useMotionValue(0);
  const { open: dossierOpen } = useDossier();

  const top = deck[0];
  const next = deck[1];

  // The dossier underneath is now on top: reset the shared drag progress in the same commit.
  useLayoutEffect(() => {
    progress.set(0);
  }, [top?.id, progress]);
  useEffect(() => () => setFiltersOpen(false), [setFiltersOpen]);

  const overlayOpen = filtersOpen || Boolean(detailId) || Boolean(match) || dossierOpen;

  const onDecided = useCallback(
    async (profileId: string, action: SwipeAction) => {
      const m = await store.swipe(profileId, action);
      if (m) setMatch(m);
    },
    [store],
  );

  // Keyboard: ← pass, → like, ↑ Double Feature, Space full dossier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " && top && !match && !filtersOpen && !dossierOpen) {
        e.preventDefault();
        setDetailId((id) => (id ? null : top.id));
        return;
      }
      if (overlayOpen || !top) return;
      const map: Record<string, SwipeAction> = { ArrowLeft: "pass", ArrowRight: "like", ArrowUp: "super" };
      const action = map[e.key];
      if (action) {
        e.preventDefault();
        topRef.current?.decide(action);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [top, overlayOpen, match, filtersOpen, dossierOpen]);

  const detailProfile = detailId ? profileById(detailId) : undefined;

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      {top ? (
        <>
          {/* Next dossier waits underneath; the top one slides off to reveal it. Keys keep the element (and its images) when it is promoted. */}
          {[next, top]
            .filter((p): p is Profile => Boolean(p))
            .map((p) =>
              p.id === top.id ? (
                <SwipeDossier
                  key={p.id}
                  ref={topRef}
                  profile={p}
                  progress={progress}
                  onDecided={(a) => onDecided(p.id, a)}
                />
              ) : (
                <UnderDossier key={p.id} profile={p} progress={progress} />
              ),
            )}
          <ActionBar
            onPass={() => topRef.current?.decide("pass")}
            onSuper={() => topRef.current?.decide("super")}
            onDossier={() => setDetailId(top.id)}
            onLike={() => topRef.current?.decide("like")}
          />
        </>
      ) : (
        <EmptyDeck
          hasFilters={activeFilterCount(filters) > 0}
          hasPasses={swipes.some((s) => s.action === "pass")}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          onRevisit={() => resetSwipes("passes")}
        />
      )}

      <FilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} />
      <Sheet open={Boolean(detailProfile)} onClose={() => setDetailId(null)} wide bleed label={detailProfile?.displayName}>
        {detailProfile && <ProfileDetail profile={detailProfile} compat={compat(detailProfile.id)} />}
      </Sheet>
      {profile && <MatchModal match={match} me={profile} them={match ? profileById(match.profileId) : undefined} onClose={() => setMatch(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The draggable dossier

/**
 * Track phase: the dossier follows the pointer 1:1 on the horizontal axis
 * (vertical stays native scroll on touch). Release: a spring seeded with the
 * release velocity flings it off, or snaps it home fast. No tilt: it is a
 * document sliding off the desk, not a playing card.
 */
const SwipeDossier = forwardRef<DossierHandle, { profile: Profile; progress: MotionValue<number>; onDecided: (a: SwipeAction) => void }>(function SwipeDossier(
  { profile, progress, onDecided },
  ref,
) {
  const { t } = useI18n();
  const { compat } = useStore();
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useMotionValue(1);
  const superStamp = useMotionValue(0);
  const likeOpacity = useTransform(x, [24, DISTANCE], [0, 1]);
  const passOpacity = useTransform(x, [-DISTANCE, -24], [1, 0]);
  const leaving = useRef(false);
  // A drag that ends on a poster must not also "click" it open.
  const dragged = useRef(false);

  const decide = (action: SwipeAction, velocity = 0) => {
    if (leaving.current) return;
    leaving.current = true;
    progress.set(1);
    const done = () => onDecided(action);
    if (reduce) {
      animate(opacity, 0, { duration: 0.15 }).then(done);
      return;
    }
    if (action === "super") {
      superStamp.set(1);
      animate(y, -48, { duration: 0.28, ease: EASE_OUT });
      animate(opacity, 0, { duration: 0.28, ease: EASE_OUT }).then(done);
      return;
    }
    const dir = action === "like" ? 1 : -1;
    const target = dir * (window.innerWidth + 160);
    // A button press applies no force: ease-out, no bounce. A fling keeps its momentum.
    const motionCfg = velocity
      ? { type: "spring" as const, stiffness: 260, damping: 36, velocity, restDelta: 40, restSpeed: 400 }
      : { duration: 0.34, ease: EASE_OUT };
    animate(x, target, motionCfg).then(done);
  };

  useImperativeHandle(ref, () => ({ decide: (a) => decide(a) }));

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    if (offset.x > DISTANCE || velocity.x > VELOCITY) return decide("like", velocity.x);
    if (offset.x < -DISTANCE || velocity.x < -VELOCITY) return decide("pass", velocity.x);
    animate(x, 0, { type: "spring", stiffness: 560, damping: 38, velocity: velocity.x });
    animate(progress, 0, { type: "spring", stiffness: 560, damping: 40 });
  };

  return (
    <motion.div
      className="absolute inset-0 z-[2] cursor-grab touch-pan-y select-none active:cursor-grabbing"
      style={{ x, y, opacity }}
      drag="x"
      dragDirectionLock
      dragMomentum={false}
      dragElastic={1}
      onPointerDownCapture={() => {
        dragged.current = false;
      }}
      onDragStart={() => {
        dragged.current = true;
      }}
      onClickCapture={(e) => {
        if (dragged.current) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
      onDrag={(_, info) => progress.set(Math.min(1, Math.abs(info.offset.x) / 220))}
      onDragEnd={onDragEnd}
      aria-roledescription={t.actions.cardRole}
      aria-label={`${profile.displayName}, ${profile.age}, ${profile.city}`}
    >
      <Dossier
        profile={profile}
        compat={compat(profile.id)}
        preload
        stamps={
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <motion.span style={{ opacity: likeOpacity }} className="display absolute top-5 left-5 bg-cobalt px-4 py-2 text-[2.2rem] text-white">
              {t.stamps.like} →
            </motion.span>
            <motion.span style={{ opacity: passOpacity }} className="display absolute top-5 right-5 border-2 border-paper bg-ink px-4 py-2 text-[2.2rem] text-paper">
              ← {t.stamps.pass}
            </motion.span>
            <motion.span style={{ opacity: superStamp }} className="display absolute top-5 left-5 bg-cobalt px-4 py-2 text-[2.2rem] text-white">
              ↑ {t.stamps.super}
            </motion.span>
          </div>
        }
      />
    </motion.div>
  );
});

/** The next dossier, underneath: visible only where the top one has moved away, dimmed until it takes over. */
function UnderDossier({ profile, progress }: { profile: Profile; progress: MotionValue<number> }) {
  const { compat } = useStore();
  const dim = useTransform(progress, [0, 1], [0.6, 0]);
  return (
    <div className="pointer-events-none absolute inset-0 z-[1]" aria-hidden>
      {/* Preloaded on purpose: when the top dossier leaves, this one is already decoded. */}
      <Dossier profile={profile} compat={compat(profile.id)} preload />
      <motion.div className="absolute inset-0 bg-ink" style={{ opacity: dim }} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Action bar: four architectural cells, fixed under the person column

function ActionBar({ onPass, onSuper, onDossier, onLike }: { onPass: () => void; onSuper: () => void; onDossier: () => void; onLike: () => void }) {
  const { t } = useI18n();
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 grid h-16 grid-cols-4 border-t border-line bg-ink lg:right-1/2 lg:h-24 lg:border-r">
      <Cell label={t.actions.pass} hint="←" onClick={onPass}>
        <span aria-hidden>←</span> {t.discover.pass}
      </Cell>
      <Cell label={t.actions.super} hint="↑" onClick={onSuper}>
        <span aria-hidden>↑</span> <span className="hidden sm:inline">{t.discover.doubleFeatureA}</span>
        <span className="sm:hidden">{t.discover.doubleFeatureShort}</span>
        <span className="hidden sm:inline">
          <br />
          {t.discover.doubleFeatureB}
        </span>
      </Cell>
      <Cell label={t.actions.info} hint="Space" onClick={onDossier}>
        <span className="hidden sm:inline">
          {t.discover.fullA}
          <br />
          {t.discover.fullB}
        </span>
        <span className="sm:hidden">{t.discover.fullShort}</span>
      </Cell>
      <Cell label={t.actions.like} hint="→" onClick={onLike} primary>
        {t.discover.like} <span aria-hidden>→</span>
      </Cell>
    </div>
  );
}

function Cell({ label, hint, onClick, children, primary = false }: { label: string; hint: string; onClick: () => void; children: ReactNode; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={`${label} (${hint})`}
      className={cn(
        "cell-btn group flex items-center justify-center gap-1.5 border-l border-line first:border-l-0 lg:gap-3",
        primary ? "border-cobalt bg-cobalt text-white hover:bg-cobalt-hover" : "text-paper hover:bg-card",
      )}
    >
      <span className="flex items-center gap-1.5 lg:gap-3">
        <Bracket side="left" primary={primary} />
        <span
          className={cn(
            "text-center leading-[1.1] uppercase",
            primary ? "display text-[1.35rem] whitespace-nowrap lg:text-[2.3rem]" : "font-mono text-[11px] tracking-[0.04em] lg:text-[17px]",
          )}
        >
          {children}
        </span>
        <Bracket side="right" primary={primary} />
      </span>
    </button>
  );
}

/** The tall, thin bracket glyphs of the action cells. */
function Bracket({ side, primary }: { side: "left" | "right"; primary: boolean }) {
  return (
    <span aria-hidden className={cn("hidden font-mono leading-none font-extralight lg:inline", primary ? "text-[3.2rem]" : "text-[3.1rem] text-paper/90")}>
      {side === "left" ? "[" : "]"}
    </span>
  );
}

// ---------------------------------------------------------------------------

function EmptyDeck({ hasFilters, hasPasses, onResetFilters, onRevisit }: { hasFilters: boolean; hasPasses: boolean; onResetFilters: () => void; onRevisit: () => void }) {
  const { t } = useI18n();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="flex flex-1 flex-col items-start justify-end gap-6 p-5 lg:p-10"
    >
      <p className="mono">00 / {t.deck.queueEmpty}</p>
      <h2 className="display text-[5rem] text-paper lg:text-[9rem]">{t.deck.emptyTitle}</h2>
      <p className="max-w-md text-[16px] leading-relaxed text-mist">{t.deck.emptyBody}</p>
      <div className="flex flex-wrap gap-3">
        {hasFilters && (
          <Button variant="accent" size="lg" onClick={onResetFilters}>
            {t.deck.resetFilters}
          </Button>
        )}
        {hasPasses && (
          <Button variant="ghost" size="lg" onClick={onRevisit}>
            {t.deck.revisitPasses}
          </Button>
        )}
      </div>
    </motion.div>
  );
}
