import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_FILTERS, type Filters, type Match, type Message, type Profile, type Snapshot, type Swipe } from "../types";
import type { MeetboxdRepository } from "./repository";

/**
 * Supabase-backed repository mapping the domain model onto `supabase/schema.sql`.
 * Uses anonymous auth by default so the flow works without a login screen;
 * swap `ensureUser` for your own auth when you add one.
 */

interface ProfileRow {
  id: string;
  username: string;
  display_name: string;
  age: number;
  city: string;
  letterboxd_username: string | null;
  bio: string;
  mode: Profile["mode"];
  four_favorites: Profile["favorites"];
  top_five: Profile["topFive"] | null;
  favorite_directors: string[];
  genres: Profile["genres"];
  hot_take: string | null;
  last_watched: Profile["lastWatched"] | null;
  double_feature: Profile["doubleFeature"] | null;
  eras: NonNullable<Profile["eras"]>;
  vibes: NonNullable<Profile["vibes"]>;
  photo_url: string | null;
  created_at: string;
}

interface MatchRow {
  id: string;
  user_a: string;
  user_b: string;
  score: number | null;
  via: Match["via"];
  a_last_read_at: string;
  b_last_read_at: string;
  created_at: string;
}

interface MessageRow {
  id: string;
  match_id: string;
  sender_id: string;
  kind: Message["kind"];
  body: string | null;
  film: Message["film"] | null;
  created_at: string;
}

const FILTERS_KEY = "meetboxd:filters:v1";

const toProfile = (r: ProfileRow): Profile => ({
  id: r.id,
  username: r.username,
  displayName: r.display_name,
  age: r.age,
  city: r.city,
  letterboxd: r.letterboxd_username ?? undefined,
  bio: r.bio,
  mode: r.mode,
  favorites: r.four_favorites,
  topFive: r.top_five ?? undefined,
  directors: r.favorite_directors,
  genres: r.genres,
  hotTake: r.hot_take ?? undefined,
  lastWatched: r.last_watched ?? undefined,
  doubleFeature: r.double_feature ?? undefined,
  eras: r.eras,
  vibes: r.vibes,
  photo: r.photo_url ?? undefined,
  createdAt: r.created_at,
});

const plain = (t: Profile["bio"] | undefined) => (t === undefined ? null : typeof t === "string" ? t : t.en);

const fromProfile = (p: Profile, uid: string) => ({
  id: uid,
  username: p.username,
  display_name: p.displayName,
  age: p.age,
  city: p.city,
  letterboxd_username: p.letterboxd ?? null,
  bio: plain(p.bio) ?? "",
  mode: p.mode,
  four_favorites: p.favorites,
  top_five: p.topFive ?? null,
  favorite_directors: p.directors,
  genres: p.genres,
  hot_take: plain(p.hotTake),
  last_watched: p.lastWatched ?? null,
  double_feature: p.doubleFeature ? { film: p.doubleFeature.film, note: plain(p.doubleFeature.note) ?? undefined } : null,
  eras: p.eras ?? [],
  vibes: p.vibes ?? [],
  photo_url: p.photo ?? null,
});

export class SupabaseRepository implements MeetboxdRepository {
  readonly kind = "supabase" as const;
  readonly simulated = false;
  private db: SupabaseClient;
  private uid: string | null = null;

  constructor(url: string, anonKey: string) {
    this.db = createClient(url, anonKey, { auth: { persistSession: true } });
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

  private toMatch(r: MatchRow, me: string): Match {
    const mine = r.user_a === me;
    return {
      id: r.id,
      profileId: mine ? r.user_b : r.user_a,
      createdAt: r.created_at,
      score: r.score ?? 0,
      via: r.via,
      lastReadAt: mine ? r.a_last_read_at : r.b_last_read_at,
    };
  }

  private toMessage(r: MessageRow, me: string): Message {
    return {
      id: r.id,
      matchId: r.match_id,
      from: r.sender_id === me ? "me" : "them",
      kind: r.kind,
      text: r.body ?? undefined,
      film: r.film ?? undefined,
      at: r.created_at,
    };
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
          .in("match_id", matchRows.map((m) => m.id))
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
      matches: matchRows.map((r) => this.toMatch(r, me)),
      messages: (messages.data ?? []).map((r) => this.toMessage(r, me)),
      filters,
    };
  }

  async listCandidates(): Promise<Profile[]> {
    const me = await this.ensureUser();
    const { data, error } = await this.db.from("profiles").select("*").neq("id", me).limit(200).returns<ProfileRow[]>();
    if (error) throw error;
    return (data ?? []).map(toProfile);
  }

  async saveProfile(profile: Profile): Promise<Profile> {
    const me = await this.ensureUser();
    const { data, error } = await this.db.from("profiles").upsert(fromProfile(profile, me)).select().single<ProfileRow>();
    if (error) throw error;
    return toProfile(data);
  }

  async recordSwipe(swipe: Swipe): Promise<Match | null> {
    const me = await this.ensureUser();
    const { error } = await this.db
      .from("swipes")
      .upsert({ swiper_id: me, swipee_id: swipe.profileId, action: swipe.action, created_at: swipe.at });
    if (error) throw error;
    if (swipe.action === "pass") return null;
    const [a, b] = [me, swipe.profileId].sort();
    const { data } = await this.db.from("matches").select("*").eq("user_a", a).eq("user_b", b).maybeSingle<MatchRow>();
    return data ? this.toMatch(data, me) : null;
  }

  async sendMessage(message: Message): Promise<void> {
    const me = await this.ensureUser();
    const { error } = await this.db.from("messages").insert({
      id: message.id,
      match_id: message.matchId,
      sender_id: me,
      kind: message.kind,
      body: message.text ?? null,
      film: message.film ?? null,
      created_at: message.at,
    });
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
    await this.db.from("matches").update({ [column]: at }).eq("id", matchId);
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

  subscribe(onMessage: (message: Message) => void): () => void {
    const channel = this.db
      .channel("meetboxd-messages")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        if (!this.uid) return;
        const row = payload.new as MessageRow;
        if (row.sender_id !== this.uid) onMessage(this.toMessage(row, this.uid));
      })
      .subscribe();
    return () => {
      void this.db.removeChannel(channel);
    };
  }
}
