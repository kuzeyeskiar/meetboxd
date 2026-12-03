import type { Match, Swipe } from "./types";

/** The most recent swipe, unless it turned into a match (a match is a conversation now: no taking it back). */
export function lastUndoable(swipes: Swipe[], matches: Match[]): Swipe | null {
  const last = swipes.reduce<Swipe | null>((a, s) => (!a || s.at >= a.at ? s : a), null);
  if (!last || matches.some((m) => m.profileId === last.profileId)) return null;
  return last;
}
