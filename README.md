# Meetboxd

**Find someone whose Four Favorites rhyme with yours.**

Meetboxd is a social discovery and dating web app for the Letterboxd crowd. Cinephiles build a profile around their taste — Four Favorites, three favorite directors, genres, a hot take, their last watch and a *Double Feature* pick — then swipe through each other's cards, match on a transparent **cinema compatibility score**, and talk films in a chat that can send poster cards.

> Meetboxd is an independent community project and is not affiliated with Letterboxd.

---

## Quick start

```bash
npm install && npm run dev
```

Open <http://localhost:3000>. No keys, no database, no setup: the app runs fully in demo mode with a built-in catalog of 86 films, 14 seed cinephiles, localStorage persistence and simulated chat replies.

| Script              | What it does                          |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Dev server                            |
| `npm run build`     | Production build                      |
| `npm start`         | Serve the production build            |
| `npm run typecheck` | `tsc --noEmit`                        |
| `npm run lint`      | ESLint (Next.js core-web-vitals + TS) |
| `npm test`          | Vitest unit tests                     |

## Features

- **30-second onboarding** — name, `@username`, age, city, optional Letterboxd link, bio; mode (**Date**, **Film Buddy**, **Both**); searchable Four Favorites picker; up to three directors; genres; hot take; last watched with half-star rating; Double Feature pick. Live card preview while you type, plus *Use a sample profile*.
- **Swipe deck** — physics-based drag (tilt follows your grip, velocity-aware fling, spring snap-back), LIKE / PASS / DOUBLE FEATURE stamps, buttons and keyboard shortcuts:

  | Key     | Action                       |
  | ------- | ---------------------------- |
  | `←`     | Pass                         |
  | `→`     | Like                         |
  | `↑`     | Double Feature invite (super) |
  | `Space` | Open the full profile        |

- **Cards** — identity, mode badge, live compatibility ring and a one-line "common ground" summary; Four Favorites strip (hover/tap for title · year · director); directors, genres, hot take, last watched (`★★★★½`) and Double Feature. An expandable drawer adds bio, top five, eras, atmosphere and *Why you'd get along* with a per-dimension score breakdown.
- **Filters** — mode, genres, minimum match %, era and atmosphere.
- **It's a Double Feature!** — match screen with both Four Favorites side by side, the score, an automatic first-date film suggestion, and a shareable 1080×1350 match card (post to X, download/share for Instagram, copy text).
- **Matches & chat** — unread badges, compatibility per match, icebreakers generated from your overlap, film cards (poster + year + director + note) and a demo reply simulator with typing indicators that answers in the UI language.
- **EN / TR** — English by default, one tap to Turkish. Seed content is bilingual.
- **Responsive** — mobile-first with a bottom tab bar; on desktop a side rail, a centered stage and a "Now showing" analysis panel.

## Architecture

```
app/                    Routes (App Router): /, /onboarding, /discover, /matches, /matches/[id], /profile
components/
  discover/             SwipeCard, ProfileCard, ProfileDetail, FilterSheet, MatchModal, DiscoverView
  onboarding/           OnboardingFlow, FilmPicker, DirectorPicker
  matches/              MatchList, ChatView, MatchesLayout
  layout/ ui/ landing/ profile/
lib/
  compatibility.ts      Cinema Compatibility Engine (pure, locale-agnostic)
  conversation.ts       Icebreakers + demo reply simulator
  tmdb.ts               TMDB adapter with catalog fallback
  services/             Repository interface, LocalRepository, SupabaseRepository, demo like-back engine
  store.tsx             React state + persistence via the repository
  i18n/                 en.ts (source of truth) + tr.ts (type-checked mirror)
  share-card.ts         Canvas renderer for the shareable match card
data/                   films.ts (catalog), profiles.ts (14 seeds), taxonomy.ts (genres, eras, vibes)
supabase/schema.sql     Postgres schema + RLS
tests/                  Vitest suites
```

The UI only talks to `MeetboxdRepository` (`lib/services/repository.ts`). Swapping localStorage for Postgres is an environment variable, not a rewrite.

Because profile, matches and language live in the browser, the app shell renders client-side only (`use(browser())` inside a `<Suspense>` boundary); the server ships a deterministic splash screen.

### Compatibility engine (`lib/compatibility.ts`)

Five weighted dimensions, each scored 0–1:

| Dimension | Weight | Signal |
| --------- | -----: | ------ |
| Films | 32% | Shared Four Favorites (strongest), shared top-five / Double Feature / highly rated last watch, and different films by the same director |
| Directors | 26% | Shared favorite directors, plus "cross" links (they love Tarkovsky, *Stalker* is in your Four) |
| Genres | 20% | Jaccard overlap of declared genres + cosine similarity of genre vectors from favorites |
| Eras | 12% | Cosine similarity of decade distributions (favorites + declared eras) |
| Atmosphere | 10% | Overlap of vibes (declared or inferred from genres) |

Diminishing returns keep one shared favorite meaningful without four being "4× better"; small bonuses apply for matching Double Feature picks and the same last watch. The raw value is calibrated to a 1–99% score (unrelated tastes land ~20–35%, kindred spirits 85%+). The engine also returns structured **highlights** ("You're both Wong Kar-wai devotees") that the UI renders in either language, and `suggestFirstDateFilm()` picks a film neither of you has in your Four from your shared directors, genres and eras.

## TMDB

Set `NEXT_PUBLIC_TMDB_API_KEY` (v3 key or v4 read-access token) to enable live search and real posters. Without it, search uses the built-in catalog and every poster is an editorial, Criterion-style design generated from a hand-tuned palette. Real posters fade in over that artwork and are simply dropped if they fail, so a broken image never shows.

*This product uses the TMDB API but is not endorsed or certified by TMDB.*

## Supabase

1. Create a project and run [`supabase/schema.sql`](supabase/schema.sql) (tables `profiles`, `swipes`, `matches`, `messages`; enums; a trigger that creates a match on mutual like; RLS so swipes stay private, only participants read matches and messages, and only read-receipt columns are writable; realtime on messages).
2. Enable **Auth → Providers → Anonymous sign-ins** (or wire in your own auth in `SupabaseRepository.ensureUser`).
3. Copy `.env.example` to `.env.local` and set:

```bash
NEXT_PUBLIC_DATA_BACKEND=supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=…
```

In Supabase mode the deck shows real profiles from your database (the seed cinephiles are demo-only), matches come from the trigger, and new messages stream in over realtime. The Supabase client is loaded lazily, so demo mode doesn't ship it.

## Türkçe özet

Meetboxd; sinefillerin Dört Favori, favori yönetmenler, türler, tartışmalı film fikirleri ve "Birlikte İzleyelim" seçimleri üzerinden birbirini keşfedip eşleştiği bir sosyal tanışma uygulamasıdır. `npm install && npm run dev` ile hiçbir anahtar gerekmeden demo modunda çalışır. Arayüzde tek tıkla Türkçeye geçebilirsiniz. Canlı film araması için `NEXT_PUBLIC_TMDB_API_KEY`, kalıcı veritabanı için yukarıdaki Supabase adımlarını kullanın.

*Meetboxd bağımsız bir topluluk projesidir; Letterboxd ile resmi bir bağlantısı yoktur.*
