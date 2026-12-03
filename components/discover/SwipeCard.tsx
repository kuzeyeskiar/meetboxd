"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue, type PanInfo } from "framer-motion";
import { forwardRef, useImperativeHandle, useRef } from "react";
import type { Compatibility } from "@/lib/compatibility";
import { useI18n } from "@/lib/i18n";
import type { Profile, SwipeAction } from "@/lib/types";
import { IconTicket } from "../ui/Icons";
import { ProfileCard } from "./ProfileCard";

export interface SwipeCardHandle {
  swipe: (action: SwipeAction) => void;
}

const DISTANCE = 110; // px past which a release commits
const VELOCITY = 600; // px/s flick that commits regardless of distance
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/**
 * Track phase: the card is the finger (motion values, no springs, no React
 * state per move). Release phase: a spring seeded with the release velocity
 * either flings it off-screen or snaps it home. Tilt follows the grip: grab
 * low and it rotates the other way, like a real card.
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
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const grabSign = useMotionValue(1);
  const rotate = useTransform<number, number>([x, grabSign], ([vx, s]) => (vx / 360) * 12 * s);
  const likeOpacity = useTransform(x, [28, DISTANCE], [0, 1]);
  const passOpacity = useTransform(x, [-DISTANCE, -28], [1, 0]);
  const superOpacity = useTransform<number, number>([x, y], ([vx, vy]) => (Math.abs(vx) > 80 ? 0 : Math.min(1, Math.max(0, (-vy - 30) / 80))));
  const leaving = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const fling = (action: SwipeAction, velocity = { x: 0, y: 0 }) => {
    if (leaving.current) return;
    leaving.current = true;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const fromButton = velocity.x === 0 && velocity.y === 0;
    progress.set(1);
    const done = () => onSwiped(action);

    if (reduce) {
      // No travel: a short fade says the same thing.
      animate(cardRef.current!, { opacity: 0 }, { duration: 0.15 }).then(done);
      return;
    }
    // A button press applies no force: ease-out, no bounce. A fling keeps its momentum.
    const motion = (v: number) =>
      fromButton ? { duration: 0.34, ease: EASE_OUT } : { type: "spring" as const, stiffness: 240, damping: 34, velocity: v, restDelta: 40, restSpeed: 400 };

    if (action === "super") {
      animate(x, x.get() + velocity.x * 0.05, motion(velocity.x));
      animate(y, -h - 200, motion(velocity.y)).then(done);
    } else {
      const dir = action === "like" ? 1 : -1;
      animate(y, fromButton ? -24 : y.get() + velocity.y * 0.1, motion(velocity.y));
      animate(x, dir * (w * 0.6 + 480), motion(velocity.x)).then(done);
    }
  };

  useImperativeHandle(ref, () => ({ swipe: (a) => fling(a) }));

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    const upward = (offset.y < -DISTANCE && Math.abs(offset.x) < DISTANCE) || (velocity.y < -VELOCITY && Math.abs(velocity.x) < VELOCITY * 0.7);
    if (upward) return fling("super", velocity);
    if (offset.x > DISTANCE || velocity.x > VELOCITY) return fling("like", velocity);
    if (offset.x < -DISTANCE || velocity.x < -VELOCITY) return fling("pass", velocity);
    // Didn't commit: home, fast, with the release velocity and a touch of bounce (a drag applied force).
    const home = (v: number) => ({ type: "spring" as const, stiffness: 560, damping: 34, velocity: v });
    animate(x, 0, home(velocity.x));
    animate(y, 0, home(velocity.y));
    animate(progress, 0, { type: "spring", stiffness: 560, damping: 40 });
  };

  return (
    <motion.div
      ref={cardRef}
      className="absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing"
      style={{ x, y, rotate, zIndex: 2, willChange: "transform" }}
      drag
      dragMomentum={false}
      dragElastic={1}
      onPointerDown={(e) => {
        const rect = cardRef.current?.getBoundingClientRect();
        if (rect) grabSign.set(e.clientY > rect.top + rect.height * 0.6 ? -1 : 1);
      }}
      onDrag={(_, info) => progress.set(Math.min(1, Math.hypot(info.offset.x, info.offset.y) / 180))}
      onDragEnd={onDragEnd}
      aria-roledescription={t.actions.cardRole}
      aria-label={`${profile.displayName}, ${profile.age}, ${profile.city}`}
    >
      <ProfileCard profile={profile} compat={compat} onMore={onMore} preload />

      {/* Verdict marks, clipped to the card */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]" aria-hidden>
        <motion.div style={{ opacity: likeOpacity }} className="absolute top-20 left-6 -rotate-[10deg]">
          <span className="stamp block text-[1.35rem] text-amber">{t.stamps.like}</span>
        </motion.div>
        <motion.div style={{ opacity: passOpacity }} className="absolute top-20 right-6 rotate-[10deg]">
          <span className="stamp block text-[1.35rem] text-paper">{t.stamps.pass}</span>
        </motion.div>
        <motion.div style={{ opacity: superOpacity }} className="absolute inset-x-0 top-[38%] flex justify-center">
          <span className="stamp flex items-center gap-2 text-[1.05rem] whitespace-nowrap text-amber">
            <IconTicket size={18} weight="fill" /> {t.stamps.super}
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
});

/**
 * The next card, waiting behind: same size, scaled to 0.95 and dimmed, so it is
 * fully hidden until the top card moves. It rises to full size as the top card leaves.
 */
export function BackCard({ profile, compat, progress }: { profile: Profile; compat: Compatibility | null; progress: MotionValue<number> }) {
  const scale = useTransform(progress, [0, 1], [0.95, 1]);
  const dim = useTransform(progress, [0, 1], [0.5, 0]);
  return (
    <motion.div className="pointer-events-none absolute inset-0" style={{ scale, zIndex: 1 }} aria-hidden>
      <ProfileCard profile={profile} compat={compat} />
      <motion.div className="absolute inset-0 rounded-[1.75rem] bg-ink" style={{ opacity: dim }} />
    </motion.div>
  );
}
