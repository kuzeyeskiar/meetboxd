# Meetboxd

**Find someone whose Four Favorites rhyme with yours.**

Meetboxd is a social discovery and dating web app for the Letterboxd crowd. Cinephiles build a profile around their taste (a portrait, Four Favorites, three favorite directors, genres, a hot take, their last watch and a *Double Feature* pick), swipe through each other's cards, match on a transparent **cinema compatibility score**, and talk films in a chat that sends real poster cards.

Everything on screen is real: IMDb poster art, IMDb ids and ratings, director portraits, and live search across all of IMDb (or TMDB).

> Meetboxd is an independent community project and is not affiliated with Letterboxd.

---

## Quick start

```bash
npm install && npm run dev
```

Open <http://localhost:3000>. No keys, no database: the app runs in demo mode with live IMDb search, a curated catalog of 86 films, 14 seed cinephiles, localStorage persistence and simulated chat replies.

| Script                  | What it does                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`           | Dev server                                                                          |
| `npm run build`         | Production build                                                                    |
| `npm start`             | Serve the production build                                                          |
| `npm run typecheck`     | `tsc --noEmit`                                                                      |
| `npm run lint`          | ESLint (Next.js core-web-vitals + TS)                                               |
| `npm test`              | Vitest unit tests                                                                   |
| `npm run verify:images` | Live check: every poster, director portrait and profile portrait answers 200 image/* |

## Features

- **Real cinema data.** 86 catalog films carry their IMDb id, IMDb poster art, runtime, country and IMDb rating; 58 directors carry their IMDb portrait and signature films; the 14 seed cinephiles have editorial portraits. `npm run verify:images` checks all 318 image URLs (original + the CDN-sized variant the UI requests).
- **Live search for any film or director**: `GET /api/cinema/search?q=…&type=movie|director` (see below). Pick a film that isn't in the catalog and it arrives with its real poster.
- **30-second onboarding**: portrait upload (cropped to 4:5, downscaled, EXIF stripped), name, `@username`, age, city, Letterboxd link, bio; mode (**Date**, **Film Buddy**, **Both**); Four Favorites from live search; up to three directors with portraits; genres; hot take; last watched with half-star rating; Double Feature pick. Live card preview while you type, plus *Use a sample profile*.
- **Swipe deck**: the card tracks the finger 1:1 (tilt follows your grip), releases into a velocity-seeded spring, and snaps home fast if you don't commit. The next card waits behind at `scale(0.95)`, dimmed, and rises as the top card leaves. Buttons and keys:

  | Key     | Action                        |
  | ------- | ----------------------------- |
  | `←`     | Pass                          |
  | `→`     | Like                          |
  | `↑`     | Double Feature invite (super) |
  | `Space` | Open the full profile         |

- **Cards**: full-bleed portrait on top with name, age, city and mode set in Instrument Serif; a frosted `87% match` pill; the Four Favorites as real 2:3 posters (hover or tap for title, year and IMDb rating); directors; the hot take on a thin amber rule. The full profile opens as an editorial bottom sheet: bio, *Why you'd get along* with the per-dimension breakdown, directors with portraits, last watched `★★★★½`, Double Feature, top five.
- **It's a Double Feature.** Both portraits, both Four Favorites, the score as type (never a ring), a first-date film suggestion, and a 1080×1350 share card drawn with the real portraits and posters.
- **Matches & chat**: unread badges, icebreakers generated from your overlap, film cards with poster + year + director + IMDb rating, and a demo reply simulator.
- **EN / TR**: English by default, one tap to Turkish. Seed content is bilingual.
- **Responsive & native-feeling**: mobile-first with a frosted tab bar; side rail and a "Now showing" analysis panel on desktop. Safe areas, `dvh` units, 16px inputs on touch, hover gated to fine pointers, ≥44px touch targets, `prefers-reduced-motion` respected.

## Live cinema search

`GET /api/cinema/search?q=<query>&type=movie|director` (route handler, `app/api/cinema/search/route.ts`):

1. **`TMDB_API_KEY` set** → TMDB v3: `/search/movie` + `/movie/{id}?append_to_response=credits,external_ids` for the top hits (director, IMDb id, runtime, genres, poster), `/search/person` for directors (portrait + known films).
2. **No key** → IMDb's public suggestion index (`v3.sg.media-imdb.com/suggestion/titles|names/x/<q>.json`): title, year, `tt…` id, top-billed cast and the official poster; for people, their portrait and known-for credit.
3. Results are **merged with the curated catalog** (a live result that is a catalog film comes back with its director, genres and IMDb rating; curated directors come first with their signature films). If every upstream fails, the catalog answers.

Upstream calls live in `lib/cinema/search.ts` as `"use cache"` functions with `cacheLife("hours")`; they throw on failure so a degraded answer is never cached. The response carries `Cache-Control: public, max-age=60, s-maxage=3600, stale-while-revalidate=86400`. The browser only ever talks to `/api/cinema/search`: no CORS, no key in the bundle.

**Images** are sized by the CDNs themselves (`lib/images.ts`): Amazon/IMDb `._V1_QL75_UX<w>_`, TMDB `w92…w780`, Unsplash `w/h/crop=faces`. `next/image` uses these as loaders, so you get a real `srcset` without routing 8000-pixel originals through a server optimizer. `images.remotePatterns` allowlists the same three hosts.

IMDb ratings in the catalog are a snapshot (they drift by ±0.1). *This product uses the TMDB API but is not endorsed or certified by TMDB.*

## Architecture

```
app/
  layout.tsx              Root layout: always renders {children} (see "Rendering")
  page.tsx                Landing           onboarding/   Onboarding
  (app)/                  Discover, Matches, Profile share the app frame (rail + tab bar)
  api/cinema/search/      Live film & director search
components/
  discover/               SwipeCard, ProfileCard, ProfileDetail, CompatBreakdown, FilterSheet, MatchModal, DiscoverView
  onboarding/             OnboardingFlow, FilmPicker, DirectorPicker
  matches/                MatchList, ChatView
  layout/                 Screen, BrowserOnly, AppFrame, AppNav, Splash, Footer, LanguageToggle
  ui/                     Poster, Portrait, Sheet, StarInput, Icons (Phosphor), primitives
lib/
  cinema/                 imdb.ts, tmdb.ts (pure parsers), catalog.ts (search + merge), search.ts (server, cached)
  images.ts               CDN-native sizing + next/image loaders
  tmdb.ts                 Browser adapter for /api/cinema/search + poster resolution
  compatibility.ts        Cinema Compatibility Engine (pure, locale-agnostic)
  conversation.ts         Icebreakers + demo reply simulator
  share-card.ts           Canvas renderer for the match card (real images, CORS-safe)
  photo.ts                Portrait upload: crop, downscale, strip EXIF
  services/               Repository interface, LocalRepository, SupabaseRepository, demo like-back engine
  store.tsx, i18n/        React state + persistence, EN/TR dictionaries
data/                     films.ts (catalog), taxonomy.ts (genres, eras, vibes, directors), profiles.ts (seeds)
supabase/schema.sql       Postgres schema + RLS
tests/                    Vitest suites (+ images.network.test.ts behind VERIFY_IMAGES)
```

### Rendering

The profile, matches and language live in the browser, so screens that show them are browser-only. They gate themselves with `<Screen>` (`Suspense` → `BrowserOnly` → `StoreGate`) **inside their own page or pane**, never in a shared layout. The root layout and `(app)/layout.tsx` always render `{children}`, so Next.js can prerender every route and validate it for instant navigation (`cacheComponents` + `partialPrefetching`) with zero dev-overlay issues. The navigation reads the URL, so the rail and tab bar suspend in their own boundaries with same-size placeholders (no layout shift).

### Compatibility engine (`lib/compatibility.ts`)

Five weighted dimensions, each scored 0–1:

| Dimension  | Weight | Signal                                                                                                       |
| ---------- | -----: | ------------------------------------------------------------------------------------------------------------ |
| Films      |    32% | Shared Four Favorites (strongest), shared top-five / Double Feature / highly rated last watch, same-director films |
| Directors  |    26% | Shared favorite directors, plus "cross" links (they love Tarkovsky, *Stalker* is in your Four)                |
| Genres     |    20% | Jaccard overlap of declared genres + cosine similarity of genre vectors from favorites                        |
| Eras       |    12% | Cosine similarity of decade distributions (favorites + declared eras)                                         |
| Atmosphere |    10% | Overlap of vibes (declared or inferred from genres)                                                           |

Diminishing returns keep one shared favorite meaningful without four being "4× better". The raw value is calibrated to a 1–99% score. The engine also returns structured highlights that the UI renders in either language, and `suggestFirstDateFilm()` picks a film neither of you has in your Four.

## Design system

- **Palette**: darkroom canvas `#0B0E11`, surface `#13181D`, parchment type `#F5F1E8`, secondary `#8E9BA8`, and one accent, cinema amber `#E8923A`. Hairlines are `rgba(255,255,255,0.07)`. 35mm grain sits on a fixed, pointer-events-none layer.
- **Type**: Instrument Serif for display, Geist for UI, tabular numerals for every number.
- **Rules**: no score rings, no box-in-box cards, no monogram avatars, no invented poster art. Missing photo → the person's #1 favorite poster; missing poster → a quiet title slate.
- **Motion** (Emil Kowalski): `--ease-out: cubic-bezier(0.23,1,0.32,1)`, iOS sheet curve for drawers, 150–250ms UI, `scale(0.96)` press feedback, springs for gestures, transform/opacity only.
- Repo-local skills and agents in `.claude/` (see `CLAUDE.md`).

## Supabase

1. Create a project and run [`supabase/schema.sql`](supabase/schema.sql) (tables `profiles`, `swipes`, `matches`, `messages`; RLS; realtime on messages). Upgrading from the first schema? The file adds `profiles.photo_url` idempotently.
2. Enable **Auth → Providers → Anonymous sign-ins** (or wire in your own auth in `SupabaseRepository.ensureUser`).
3. Copy `.env.example` to `.env.local` and set:

```bash
NEXT_PUBLIC_DATA_BACKEND=supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=…
```

Demo uploads are stored as data URLs; in production, put portraits in Supabase Storage and save the public URL in `photo_url`.

## Türkçe özet

Meetboxd; sinefillerin portre, Dört Favori, favori yönetmenler, tartışmalı film fikirleri ve "Birlikte İzleyelim" seçimleri üzerinden birbirini keşfedip eşleştiği bir sosyal tanışma uygulamasıdır. Tüm afişler, IMDb kimlikleri, puanlar ve yönetmen portreleri gerçektir. `/api/cinema/search` üzerinden IMDb'deki (ya da `TMDB_API_KEY` tanımlıysa TMDB'deki) herhangi bir film veya yönetmen canlı aranabilir. `npm install && npm run dev` ile anahtar gerekmeden çalışır; `npm run verify:images` tüm görsel adreslerini canlı olarak doğrular. Arayüzde tek tıkla Türkçeye geçebilirsiniz.

*Meetboxd bağımsız bir topluluk projesidir; Letterboxd ile resmi bir bağlantısı yoktur.*
