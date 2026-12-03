/**
 * Core domain types for Meetboxd.
 * These mirror the Supabase schema in `supabase/schema.sql` so the data layer
 * can move from localStorage to Postgres without touching UI code.
 */

export type Locale = "en" | "tr";

/** Seed content is bilingual; user-written content is a plain string. */
export type LocalizedText = string | { en: string; tr: string };

export type Mode = "date" | "buddy" | "both";

export type GenreId =
  | "drama"
  | "romance"
  | "scifi"
  | "horror"
  | "thriller"
  | "comedy"
  | "animation"
  | "crime"
  | "fantasy"
  | "mystery"
  | "war"
  | "western"
  | "musical"
  | "documentary"
  | "experimental";

export type EraId = "classic" | "newwaves" | "eighties" | "millennium" | "contemporary";

export type VibeId =
  | "slow"
  | "neon"
  | "unsettling"
  | "romantic"
  | "cerebral"
  | "cozy"
  | "maximalist"
  | "melancholy";

export interface Film {
  /** Catalog slug (e.g. `in-the-mood-for-love`), `imdb-tt…` or `tmdb-<id>` for live results. */
  id: string;
  title: string;
  /** Original-language title when it differs (e.g. `Kış Uykusu` for Winter Sleep). */
  originalTitle?: string;
  year: number;
  /** Empty when the source doesn't know it yet (IMDb suggestions carry cast, not crew). */
  director: string;
  genres: GenreId[];
  runtime?: number;
  country?: string;
  /** Full-size poster on a CDN that resizes on the fly (IMDb/Amazon, TMDB). */
  posterUrl?: string;
  /** 16:9 frame from the official trailer (IMDb video thumbnail). */
  still?: string;
  /** `tt…` */
  imdbId?: string;
  /** IMDb user rating, 1–10. */
  imdbRating?: number;
  tmdbId?: number;
  /** TMDB vote average, 1–10 (live TMDB results only). */
  tmdbRating?: number;
  /** Top-billed cast, from IMDb's suggestion index. */
  cast?: string;
}

export interface RatedFilm {
  film: Film;
  /** 0.5 – 5 in half-star increments. */
  rating: number;
}

export interface DoubleFeaturePick {
  film: Film;
  note?: LocalizedText;
}

export interface Profile {
  id: string;
  displayName: string;
  username: string;
  age: number;
  city: string;
  letterboxd?: string;
  bio: LocalizedText;
  mode: Mode;
  favorites: Film[];
  directors: string[];
  genres: GenreId[];
  hotTake?: LocalizedText;
  lastWatched?: RatedFilm;
  doubleFeature?: DoubleFeaturePick;
  topFive?: Film[];
  /** Films they want to see next (Letterboxd watchlist), up to 8. */
  watchlist?: Film[];
  eras?: EraId[];
  vibes?: VibeId[];
  /** Portrait photo URL (Unsplash CDN for seeds, a downscaled data URL for uploads). */
  photo?: string;
  createdAt: string;
  /** Demo-only voice hints used by the simulated chat. */
  persona?: Persona;
}

export interface Persona {
  /** How likely (0–1) this person is to like you back in demo mode, before compatibility. */
  warmth: number;
  /** Short signature lines used by the simulated chat. */
  lines: { en: string[]; tr: string[] };
}

export type SwipeAction = "like" | "pass" | "super";

export interface Swipe {
  profileId: string;
  action: SwipeAction;
  at: string;
}

export interface Match {
  id: string;
  profileId: string;
  createdAt: string;
  score: number;
  /** Who initiated — `super` means it came from a Double Feature invite. */
  via: SwipeAction;
  lastReadAt: string;
}

export type MessageKind = "text" | "film" | "invite";

export type ScreeningFormat = "cinema" | "mubi" | "home";

/** A Double Feature screening invite, rendered as a ticket in chat. */
export interface ScreeningInvite {
  /** One or two films (a double bill pairs one of yours with one of theirs). */
  films: Film[];
  format: ScreeningFormat;
  /** Cinema name for `cinema`, free text otherwise. */
  venue?: string;
  /** Local start time, `YYYY-MM-DDTHH:mm` (a floating time, like a cinema listing). */
  when: string;
  note?: string;
  status: "pending" | "accepted";
}

export interface Message {
  id: string;
  matchId: string;
  from: "me" | "them";
  kind: MessageKind;
  text?: string;
  film?: Film;
  invite?: ScreeningInvite;
  at: string;
}

export interface Filters {
  mode: "any" | Mode;
  /** `any`, or a city in its English spelling (`Istanbul`, `Ankara`, `Izmir`, …). */
  city: string;
  genres: GenreId[];
  minScore: number;
  eras: EraId[];
  vibes: VibeId[];
}

export const DEFAULT_FILTERS: Filters = {
  mode: "any",
  city: "any",
  genres: [],
  minScore: 0,
  eras: [],
  vibes: [],
};

export interface Snapshot {
  profile: Profile | null;
  swipes: Swipe[];
  matches: Match[];
  messages: Message[];
  filters: Filters;
}
