import type { Profile, SwipeAction } from "../types";
import { seeded } from "../utils";

/**
 * Decides whether a seed profile "likes you back" in demo mode.
 * Deterministic per (you, them) pair so reloading never flips an outcome.
 * Higher compatibility, a warmer persona and a Double Feature invite all help.
 */
export function seedLikesBack(me: Profile, them: Profile, action: SwipeAction, score: number): boolean {
  if (action === "pass") return false;
  const warmth = them.persona?.warmth ?? 0.5;
  const p = warmth * 0.5 + (score / 100) * 0.6 + (action === "super" ? 0.25 : 0);
  return seeded(`${me.username}:${them.id}`) < p;
}
