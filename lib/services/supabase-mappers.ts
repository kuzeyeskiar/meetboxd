/**
 * Row ⇄ domain mapping for `supabase/schema.sql`. Pure, so the shape of what
 * we write to Postgres is unit-tested without a database.
 */
import type { Match, Message, Profile } from "../types";

export interface ProfileRow {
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
  watchlist: NonNullable<Profile["watchlist"]> | null;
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

export interface MatchRow {
  id: string;
  user_a: string;
  user_b: string;
  score: number | null;
  via: Match["via"];
  a_last_read_at: string;
  b_last_read_at: string;
  created_at: string;
}

export interface MessageRow {
  id: string;
  match_id: string;
  sender_id: string;
  kind: Message["kind"];
  body: string | null;
  film: Message["film"] | null;
  invite: Message["invite"] | null;
  created_at: string;
}

export const toProfile = (r: ProfileRow): Profile => ({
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
  watchlist: r.watchlist?.length ? r.watchlist : undefined,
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

/** Seed content is bilingual; a row holds one language (English, the canonical one). */
const plain = (t: Profile["bio"] | undefined) => (t === undefined ? null : typeof t === "string" ? t : t.en);

export const fromProfile = (p: Profile, uid: string): Omit<ProfileRow, "created_at"> => ({
  id: uid,
  username: p.username,
  display_name: p.displayName,
  age: p.age,
  city: p.city,
  letterboxd_username: p.letterboxd ?? null,
  bio: plain(p.bio) ?? "",
  mode: p.mode,
  four_favorites: p.favorites.slice(0, 4),
  top_five: p.topFive?.slice(0, 5) ?? null,
  watchlist: p.watchlist?.slice(0, 8) ?? [],
  favorite_directors: p.directors.slice(0, 3),
  genres: p.genres,
  hot_take: plain(p.hotTake),
  last_watched: p.lastWatched ?? null,
  double_feature: p.doubleFeature ? { film: p.doubleFeature.film, note: plain(p.doubleFeature.note) ?? undefined } : null,
  eras: p.eras ?? [],
  vibes: p.vibes ?? [],
  photo_url: p.photo ?? null,
});

export function toMatch(r: MatchRow, me: string): Match {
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

export function toMessage(r: MessageRow, me: string): Message {
  return {
    id: r.id,
    matchId: r.match_id,
    from: r.sender_id === me ? "me" : "them",
    kind: r.kind,
    text: r.body ?? undefined,
    film: r.film ?? undefined,
    invite: r.invite ?? undefined,
    at: r.created_at,
  };
}

export function fromMessage(m: Message, me: string): MessageRow {
  return {
    id: m.id,
    match_id: m.matchId,
    sender_id: me,
    kind: m.kind,
    body: m.text ?? null,
    film: m.film ?? null,
    invite: m.invite ?? null,
    created_at: m.at,
  };
}

/** `data:image/jpeg;base64,…` → bytes + content type, for Storage uploads. */
export function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; type: string } | null {
  const m = /^data:([^;,]+)(;base64)?,([\s\S]*)$/.exec(dataUrl);
  if (!m) return null;
  const type = m[1]!;
  const payload = m[3]!;
  if (m[2]) {
    const bin = atob(payload);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, type };
  }
  return { bytes: new TextEncoder().encode(decodeURIComponent(payload)), type };
}
