import type { Filters, Match, Message, Profile, Snapshot, Swipe } from "../types";

/** Live changes pushed by a real backend (Supabase realtime). */
export interface LiveEvents {
  onMessage?: (message: Message) => void;
  /** An existing message changed (a screening invite was accepted). */
  onMessageUpdate?: (message: Message) => void;
  onMatch?: (match: Match) => void;
  onMatchRemoved?: (matchId: string) => void;
}

/**
 * The single seam between UI state and persistence.
 *
 * `LocalRepository` (default) keeps everything in localStorage and simulates the
 * other side of the app. `SupabaseRepository` talks to the schema in
 * `supabase/schema.sql`. UI code only ever sees this interface.
 */
export interface MeetboxdRepository {
  readonly kind: "local" | "supabase";
  /** True when the other side of conversations is simulated (demo mode). */
  readonly simulated: boolean;

  load(): Promise<Snapshot>;
  listCandidates(): Promise<Profile[]>;
  saveProfile(profile: Profile): Promise<Profile>;
  /** Persist a swipe; resolves to a Match when the like is mutual. */
  recordSwipe(swipe: Swipe, context: { me: Profile; them: Profile; score: number }): Promise<Match | null>;
  sendMessage(message: Message): Promise<void>;
  /** Persist a screening invite's new status (accept / un-accept). */
  updateInvite(messageId: string, invite: NonNullable<Message["invite"]>): Promise<void>;
  /** Remove a match and its conversation. The swipe stays, so they don't come back to the deck. */
  unmatch(matchId: string): Promise<void>;
  markRead(matchId: string, at: string): Promise<void>;
  saveFilters(filters: Filters): Promise<void>;
  resetSwipes(scope: "all" | "passes"): Promise<void>;
  /** Forget one swipe (Undo). Callers only undo swipes that didn't make a match. */
  undoSwipe(profileId: string): Promise<void>;
  clearAll(): Promise<void>;
  /**
   * Replace local state with a backup. The local backend restores everything;
   * a real backend restores what the user owns (profile, filters) and returns
   * the snapshot it actually holds afterwards.
   */
  restore(snapshot: Snapshot): Promise<Snapshot>;
  /** Live changes (Supabase realtime). Returns an unsubscribe fn. */
  subscribe?(events: LiveEvents): () => void;
}
