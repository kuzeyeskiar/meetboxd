"use client";

import { animate, motion, useMotionValue, useTransform, type MotionValue, type PanInfo } from "framer-motion";
import { forwardRef, useImperativeHandle, useRef } from "react";
import type { Compatibility } from "@/lib/compatibility";
import { useI18n } from "@/lib/i18n";
import type { Profile, SwipeAction } from "@/lib/types";
import { ProfileCard } from "./ProfileCard";

export interface SwipeCardHandle {
  swipe: (action: SwipeAction) => void;
}

const DISTANCE = 120; // px past which a release commits
const VELOCITY = 650; // px/s flick that commits regardless of distance

/**
 * A physically draggable card: tilts with the drag (inverted if grabbed from
 * the bottom), shows LIKE / PASS / DOUBLE FEATURE stamps, flings off-screen
 * with the release velocity, or springs back into place.
 */
export const SwipeCard = forwardRef<
  SwipeCardHandle,
  {
    profile: Profile;
    compat: Compatibility | null;
    onSwiped: (action: SwipeAction) => void;
    onMore: () => void;
    progress: MotionValue<number>;
  }
>(function SwipeCard({ profile, compat, onSwiped, onMore, progress }, ref) {
  const { t } = useI18n();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const grabSign = useMotionValue(1);
  const rotate = useTransform<number, number>([x, grabSign], ([vx, s]) => (vx / 320) * 15 * s);
  const likeOpacity = useTransform(x, [24, DISTANCE], [0, 1]);
  const passOpacity = useTransform(x, [-DISTANCE, -24], [1, 0]);
  const superOpacity = useTransform<number, number>([x, y], ([vx, vy]) => (Math.abs(vx) > 90 ? 0 : Math.min(1, Math.max(0, (-vy - 30) / 90))));
  const likeScale = useTransform(likeOpacity, [0, 1], [1.25, 1]);
  const passScale = useTransform(passOpacity, [0, 1], [1.25, 1]);
  const superScale = useTransform(superOpacity, [0, 1], [1.25, 1]);
  const leaving = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const fling = (action: SwipeAction, velocity = { x: 0, y: 0 }) => {
    if (leaving.current) return;
    leaving.current = true;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ease = [0.2, 0.75, 0.35, 1] as const;
    const fromButton = velocity.x === 0 && velocity.y === 0;
    const duration = fromButton ? 0.5 : 0.38;
    progress.set(1);
    let done: { then: (onResolve: () => void) => unknown };
    if (action === "super") {
      animate(x, x.get() + velocity.x * 0.05, { duration, ease });
      done = animate(y, -h * 1.1, { duration, ease, velocity: velocity.y });
    } else {
      const dir = action === "like" ? 1 : -1;
      if (fromButton) animate(y, -30, { duration, ease });
      else animate(y, y.get() + velocity.y * 0.12, { duration, ease });
      done = animate(x, dir * (w * 0.75 + 420), { duration, ease, velocity: velocity.x });
    }
    done.then(() => onSwiped(action));
  };

  useImperativeHandle(ref, () => ({ swipe: (a) => fling(a) }));

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    const upward = (offset.y < -DISTANCE && Math.abs(offset.x) < DISTANCE) || (velocity.y < -VELOCITY && Math.abs(velocity.x) < VELOCITY * 0.7);
    if (upward) return fling("super", velocity);
    if (offset.x > DISTANCE || velocity.x > VELOCITY) return fling("like", velocity);
    if (offset.x < -DISTANCE || velocity.x < -VELOCITY) return fling("pass", velocity);
    const spring = { type: "spring" as const, stiffness: 520, damping: 32, mass: 0.9 };
    animate(x, 0, spring);
    animate(y, 0, spring);
    animate(progress, 0, spring);
  };

  return (
    <motion.div
      ref={cardRef}
      className="absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing"
      style={{ x, y, rotate, zIndex: 3 }}
      drag
      dragMomentum={false}
      dragElastic={1}
      onPointerDown={(e) => {
        const rect = cardRef.current?.getBoundingClientRect();
        if (rect) grabSign.set(e.clientY > rect.top + rect.height * 0.6 ? -1 : 1);
      }}
      onDrag={(_, info) => progress.set(Math.min(1, Math.hypot(info.offset.x, info.offset.y) / 160))}
      onDragEnd={onDragEnd}
      whileDrag={{ scale: 1.015 }}
      aria-roledescription="swipe card"
      aria-label={`${profile.displayName}, ${profile.age}, ${profile.city}`}
    >
      <ProfileCard profile={profile} compat={compat} onMore={onMore} />

      {/* Stamps — clipped to the card so rotated/scaled stamps never overflow the page */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]">
        <motion.div style={{ opacity: likeOpacity, scale: likeScale }} className="absolute top-28 left-6 -rotate-[14deg]">
          <span className="stamp block text-2xl text-green sm:text-3xl">{t.stamps.like}</span>
        </motion.div>
        <motion.div style={{ opacity: passOpacity, scale: passScale }} className="absolute top-28 right-6 rotate-[14deg]">
          <span className="stamp block text-2xl text-orange sm:text-3xl">{t.stamps.pass}</span>
        </motion.div>
        <motion.div style={{ opacity: superOpacity, scale: superScale }} className="absolute inset-x-0 bottom-28 flex justify-center">
          <span className="stamp block -rotate-[4deg] text-xl whitespace-nowrap text-blue sm:text-2xl">{t.stamps.super}</span>
        </motion.div>
      </div>

      {/* Directional edge glow */}
      <motion.div style={{ opacity: likeOpacity }} className="pointer-events-none absolute inset-0 rounded-[1.75rem] ring-2 ring-green/50 ring-inset" />
      <motion.div style={{ opacity: passOpacity }} className="pointer-events-none absolute inset-0 rounded-[1.75rem] ring-2 ring-orange/50 ring-inset" />
      <motion.div style={{ opacity: superOpacity }} className="pointer-events-none absolute inset-0 rounded-[1.75rem] ring-2 ring-blue/50 ring-inset" />
    </motion.div>
  );
});

/** A card waiting underneath the top card; it rises as the top card is dragged away. */
export function BackCard({ profile, compat, depth, progress }: { profile: Profile; compat: Compatibility | null; depth: 1 | 2; progress: MotionValue<number> }) {
  const base = depth === 1 ? 0.95 : 0.9;
  const next = depth === 1 ? 1 : 0.95;
  const scale = useTransform(progress, [0, 1], [base, next]);
  const y = useTransform(progress, [0, 1], [depth * 14, (depth - 1) * 14]);
  const opacity = useTransform(progress, [0, 1], depth === 1 ? [0.75, 1] : [0, 0.75]);
  return (
    <motion.div className="pointer-events-none absolute inset-0" style={{ scale, y, opacity, zIndex: 3 - depth }} aria-hidden>
      <ProfileCard profile={profile} compat={compat} />
    </motion.div>
  );
}
