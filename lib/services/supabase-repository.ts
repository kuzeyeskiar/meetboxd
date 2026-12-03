import type { RealtimePostgresChangesPayload, SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_FILTERS, type Filters, type Match, type Message, type Profile, type Snapshot, type Swipe } from "../types";
import type { LiveEvents, MeetboxdRepository } from "./repository";
import { getSupabase, PORTRAIT_BUCKET } from "./supabase-client";
import { dataUrlToBytes, fromMessage, fromProfile, toMatch, toMessage, toProfile, type MatchRow, type MessageRow, type ProfileRow } from "./supabase-mappers";

/**
 * Supabase-backed repository mapping the domain model onto `supabase/schema.sql`.
 *
 * Sessions: a visitor gets an anonymous (guest) session on first load, so the
 * whole flow works without a login screen; `/auth` adds Email magic link / OTP
 * sign-in and lets a guest link an email later without losing anything.
 * Portraits go to the public `portraits` bucket when it exists, otherwise the
 * downscaled JPEG data URL is stored as-is.
 */

const FILTERS_KEY = "meetboxd:filters:v1";

export class SupabaseRepository implements MeetboxdRepository {
  readonly kind = "supabase" as const;
  readonly simulated = false;
  private db: SupabaseClient;
  private uid: string | null = null;

  constructor() {
    this.db = getSupabase();
    // Signing in / out on /auth changes who "me" is.
    this.db.auth.onAuthStateChange((_event, session) => {
      this.uid = session?.user.id ?? null;
    });
  }

  private async ensureUser(): Promise<string> {
    if (this.uid) return this.uid;
    const { data } = await this.db.auth.getSession();
    let id = data.session?.user.id;
    if (!id) {
      const { data: anon, error } = await this.db.auth.signInAnonymously();
      if (error) throw error;
      id = anon.user?.id;
    }
    if (!id) throw new Error("Supabase: could not establish a session");
    this.uid = id;
    return id;
  }

  async load(): Promise<Snapshot> {
    const me = await this.ensureUser();
    const [profile, swipes, matches] = await Promise.all([
      this.db.from("profiles").select("*").eq("id", me).maybeSingle<ProfileRow>(),
      this.db.from("swipes").select("swipee_id, action, created_at").eq("swiper_id", me),
      this.db.from("matches").select("*").or(`user_a.eq.${me},user_b.eq.${me}`).returns<MatchRow[]>(),
    ]);
    const matchRows = matches.data ?? [];
    const messages = matchRows.length
      ? await this.db
          .from("messages")
          .select("*")
          .in(
            "match_id",
            matchRows.map((m) => m.id),
          )
          .order("created_at")
          .returns<MessageRow[]>()
      : { data: [] as MessageRow[] };

    let filters = DEFAULT_FILTERS;
    try {
      filters = { ...DEFAULT_FILTERS, ...JSON.parse(localStorage.getItem(FILTERS_KEY) ?? "{}") };
    } catch {
      /* keep defaults */
    }

    return {
      profile: profile.data ? toProfile(profile.data) : null,
      swipes: (swipes.data ?? []).map((s) => ({ profileId: s.swipee_id as string, action: s.action as Swipe["action"], at: s.created_at as string })),
      matches: matchRows.map((r) => toMatch(r, me)),
      messages: (messages.data ?? []).map((r) => toMessage(r, me)),
      filters,
    };
  }

  async listCandidates(): Promise<Profile[]> {
    const me = await this.ensureUser();
    const { data, error } = await this.db.from("profiles").select("*").neq("id", me).limit(200).returns<ProfileRow[]>();
    if (error) throw error;
    return (data ?? []).map(toProfile);
  }

  /** Upload a data-URL portrait to Storage; on any failure keep the data URL (still renders everywhere). */
  private async storePortrait(photo: string | undefined, uid: string): Promise<string | undefined> {
    if (!photo?.startsWith("data:")) return photo;
    const parsed = dataUrlToBytes(photo);
    if (!parsed) return photo;
    const path = `${uid}/portrait-${Date.now()}.jpg`;
    try {
      const { error } = await this.db.storage.from(PORTRAIT_BUCKET).upload(path, parsed.bytes, { contentType: parsed.type, upsert: true, cacheControl: "31536000" });
      if (error) return photo;
      return this.db.storage.from(PORTRAIT_BUCKET).getPublicUrl(path).data.publicUrl || photo;
    } catch {
      return photo;
    }
  }

  async saveProfile(profile: Profile): Promise<Profile> {
    const me = await this.ensureUser();
    const photo = await this.storePortrait(profile.photo, me);
    const { data, error } = await this.db
      .from("profiles")
      .upsert(fromProfile({ ...profile, photo }, me))
      .select()
      .single<ProfileRow>();
    if (error) throw error;
    return toProfile(data);
  }

  async recordSwipe(swipe: Swipe): Promise<Match | null> {
    const me = await this.ensureUser();
    const { error } = await this.db.from("swipes").upsert({ swiper_id: me, swipee_id: swipe.profileId, action: swipe.action, created_at: swipe.at });
    if (error) throw error;
    if (swipe.action === "pass") return null;
    const [a, b] = [me, swipe.profileId].sort();
    const { data } = await this.db.from("matches").select("*").eq("user_a", a).eq("user_b", b).maybeSingle<MatchRow>();
    return data ? toMatch(data, me) : null;
  }

  async sendMessage(message: Message): Promise<void> {
    const me = await this.ensureUser();
    const { error } = await this.db.from("messages").insert(fromMessage(message, me));
    if (error) throw error;
  }

  async updateInvite(messageId: string, invite: NonNullable<Message["invite"]>): Promise<void> {
    const { error } = await this.db.from("messages").update({ invite }).eq("id", messageId);
    if (error) throw error;
  }

  async unmatch(matchId: string): Promise<void> {
    const { error } = await this.db.from("matches").delete().eq("id", matchId);
    if (error) throw error;
  }

  async markRead(matchId: string, at: string): Promise<void> {
    const me = await this.ensureUser();
    const { data } = await this.db.from("matches").select("user_a").eq("id", matchId).maybeSingle<{ user_a: string }>();
    if (!data) return;
    const column = data.user_a === me ? "a_last_read_at" : "b_last_read_at";
    await this.db
      .from("matches")
      .update({ [column]: at })
      .eq("id", matchId);
  }

  async saveFilters(filters: Filters): Promise<void> {
    try {
      localStorage.setItem(FILTERS_KEY, JSON.stringify(filters));
    } catch {
      /* ignore */
    }
  }

  async resetSwipes(scope: "all" | "passes"): Promise<void> {
    const me = await this.ensureUser();
    let q = this.db.from("swipes").delete().eq("swiper_id", me);
    if (scope === "passes") q = q.eq("action", "pass");
    await q;
  }

  async undoSwipe(profileId: string): Promise<void> {
    const me = await this.ensureUser();
    const { error } = await this.db.from("swipes").delete().eq("swiper_id", me).eq("swipee_id", profileId);
    if (error) throw error;
  }

  async restore(snapshot: Snapshot): Promise<Snapshot> {
    // Matches and messages belong to two people: only the profile and filters are yours to restore.
    if (snapshot.profile) await this.saveProfile(snapshot.profile);
    await this.saveFilters(snapshot.filters);
    return this.load();
  }

  async clearAll(): Promise<void> {
    const me = await this.ensureUser();
    await this.db.from("profiles").delete().eq("id", me);
    await this.db.auth.signOut();
    this.uid = null;
  }

  /** Realtime: new and updated messages (invite accepted), new matches, unmatches. RLS scopes every row to you. */
  subscribe(events: LiveEvents): () => void {
    const me = () => this.uid;
    const channel = this.db
      .channel("meetboxd-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload: RealtimePostgresChangesPayload<MessageRow>) => {
        const uid = me();
        const row = payload.new as MessageRow;
        if (uid && row.sender_id !== uid) events.onMessage?.(toMessage(row, uid));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, (payload: RealtimePostgresChangesPayload<MessageRow>) => {
        const uid = me();
        if (uid) events.onMessageUpdate?.(toMessage(payload.new as MessageRow, uid));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "matches" }, (payload: RealtimePostgresChangesPayload<MatchRow>) => {
        const uid = me();
        const row = payload.new as MatchRow;
        if (uid && (row.user_a === uid || row.user_b === uid)) events.onMatch?.(toMatch(row, uid));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "matches" }, (payload: RealtimePostgresChangesPayload<MatchRow>) => {
        const id = (payload.old as Partial<MatchRow>).id;
        if (id) events.onMatchRemoved?.(id);
      })
      .subscribe();
    return () => {
      void this.db.removeChannel(channel);
    };
  }
}
