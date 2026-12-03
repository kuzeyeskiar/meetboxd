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

Open <http://localhost:3000>. No keys, no database: the app runs in demo mode with live IMDb search, a curated archive of 160 films (23 Turkish), 96 auteurs, 24 seed cinephiles across Istanbul, Ankara and Izmir, localStorage persistence and simulated chat replies. Deploying with Supabase takes three minutes: see [`DEPLOYMENT.md`](DEPLOYMENT.md).

| Script                  | What it does                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`           | Dev server                                                                          |
| `npm run build`         | Production build                                                                    |
| `npm start`             | Serve the production build                                                          |
| `npm run typecheck`     | `tsc --noEmit`                                                                      |
| `npm run lint`          | ESLint (Next.js core-web-vitals + TS)                                               |
| `npm test`              | Vitest unit tests                                                                   |
| `npm run verify:images` | Live check: every poster, still, director portrait and profile portrait answers 200 image/* (684 URLs) |

## Routes

| Route | What it is |
| ----- | ---------- |
| `/` | Landing: masthead, monumental headline, portrait + Four showcase, `NOW SCREENING` strip |
| `/onboarding` | Five reels, or `[ IMPORT LETTERBOXD .ZIP / .CSV ]` / `[ USE A SAMPLE PROFILE ]` |
| `/discover` | Full-viewport dossier deck, undo, `[ ? KEYS ]` |
| `/archive` | The Screening Room: films + auteurs, filters, sorts, live IMDb beyond the archive |
| `/matches`, `/matches/[id]` | Match list (search, All / Unread / Double Feature ★) and chat with screening tickets |
| `/profile` | Edit in place, Letterboxd import, 4:5 dossier PNG, JSON backup |
| `/u/[username]` | Public, read-only taste dossier (`/u/defne`) |
| `/auth` | Local-mode explainer, or Supabase magic link / code / guest |

## v1.0 highlights

- **Letterboxd importer** (`lib/letterboxd/`): the official export `.zip` (read client-side with a zero-dependency ZIP reader on `DecompressionStream`) or loose CSVs → Four Favorites, Top Five, Last Watched (exact half-star), Watchlist, auteurs, genres, eras; catalog-first matching, live IMDb posters for the rest; a deterministic 312-entry demo export.
- **Archive & dossiers**: every poster opens a Film Dossier (still, credits, *who loves this film*, watchlist / Double Feature / send-to-match), every director an Auteur Dossier, every person their full dossier, stacked in one sheet.
- **Discovery**: watchlist overlap (`BOTH WANT TO SEE`), city filter, undo (`Z`), keyboard HUD.
- **Screening invites**: a double bill as a brutalist ticket in chat, accept toggle, RFC 5545 `.ics` export, in-character demo replies; contextual icebreakers; unmatch.
- **Profile**: edit any section in place, JSON backup/restore, public dossier, 1080×1350 dossier and match PNG cards.
- **Turkish casing**: `İSTANBUL` in Turkish, `ISTANBUL` in English, Turkish names keep `İ` everywhere, English titles never get one (`lib/locale-text.ts`).

## Features

- **Real cinema data.** 160 catalog films carry their IMDb id, IMDb poster art, runtime, country and IMDb rating (Turkish films also their original title); 62 of them also carry a hand-picked 16:9 frame from their official trailer; 96 directors carry their IMDb id, portrait and signature films; the 24 seed cinephiles have editorial portraits. `npm run verify:images` checks all 684 image URLs (original + the CDN-sized variant the UI requests).
- **Live search for any film or director**: `GET /api/cinema/search?q=…&type=movie|director` (see below). Pick a film that isn't in the catalog and it arrives with its real poster.
- **30-second onboarding**: portrait upload (cropped to 4:5, downscaled, EXIF stripped), name, `@username`, age, city, Letterboxd link, bio; mode (**Date**, **Film Buddy**, **Both**); Four Favorites from live search; up to three directors with portraits; genres; hot take; last watched with half-star rating; Double Feature pick. Live card preview while you type, plus *Use a sample profile*.
- **Discover dossier**: the dossier tracks the pointer 1:1 horizontally, releases into a velocity-seeded spring, and snaps home fast if you don't commit; the next dossier is already decoded underneath. Action cells and keys:

  | Key     | Action                        |
  | ------- | ----------------------------- |
  | `←`     | Pass                          |
  | `→`     | Like                          |
  | `↑`     | Double Feature invite (super) |
  | `Space` | Open the full profile         |

- **Full dossier**: a numbered, 1px-ruled sheet: bio, hot take, *Why you'd get along* with the overlap bars, Four Favorites, directors with portraits, last watched `★★★★½`, Double Feature invite, top five, genres / eras / atmosphere.
- **It's a Double Feature.** Both portraits, a cobalt `87% MATCH` band (never a ring), both Four Favorites, a first-date film suggestion, and a 1080×1350 share card drawn in the same grid with the real portraits and posters.
- **Matches & chat**: unread badges, icebreakers generated from your overlap, film cards with poster + year + director + IMDb rating, and a demo reply simulator.
- **EN / TR**: English by default, one tap to Turkish. Seed content is bilingual.
- **Responsive & native-feeling**: bracket-tab top bar on desktop, a 3-cell tab bar on mobile. Safe areas, `dvh` units, 16px inputs on touch, hover gated to fine pointers, ≥44px touch targets, `prefers-reduced-motion` respected.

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
  (app)/                  Discover, Archive, Matches, Profile share the app frame (top bar + tab bar)
  u/[username]/           Public taste dossier       auth/   Account (local explainer / Supabase auth)
  opengraph-image.tsx     1200×630 OG card (next/og)  manifest.ts, apple-icon.tsx  PWA
  api/cinema/search/      Live film & director search
components/
  discover/               DiscoverView (swipe + action bar), Dossier, ProfileCard, ProfileDetail, FilterSheet, MatchModal
  onboarding/             OnboardingFlow, FilmPicker, DirectorPicker
  matches/                MatchList, ChatView, ScreeningTicket, InviteSheet
  archive/                ArchiveView (films + auteurs)
  dossier/                DossierHost (stacking sheet), FilmDossier, AuteurDossier, FilmButton, DirectorFace
  letterboxd/             LetterboxdImportPanel     profile/  ProfileView, ProfileEditor
  public/                 PublicDossier             auth/     AuthView
  layout/                 Screen, BrowserOnly, AppFrame, AppNav (top bar + tab bar), Splash, Footer, LanguageToggle
  ui/                     Poster + Still, Portrait, Sheet, FitText, StarInput, Icons, primitives
lib/
  cinema/                 imdb.ts, tmdb.ts (pure parsers), catalog.ts (search + merge), search.ts (server, cached)
  images.ts               CDN-native sizing + next/image loaders
  tmdb.ts                 Browser adapter for /api/cinema/search + poster resolution
  compatibility.ts        Cinema Compatibility Engine (pure, locale-agnostic)
  conversation.ts         Icebreakers + demo reply simulator
  share-card.ts           Canvas renderer for the match card and the 4:5 dossier card (real images, CORS-safe)
  letterboxd/             csv.ts (RFC 4180), zip.ts (reader/writer), importer.ts, demo.ts, apply.ts
  archive.ts              Who loves a film, auteur followers, archive filters/sorts
  invite.ts, ics.ts       Screening invites and RFC 5545 export
  locale-text.ts          Turkish/English casing, cities, original titles
  backup.ts               JSON backup/restore     dossier.tsx  dossier stack context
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

A small capped bonus rewards films on **both watchlists** (+0.015 each, up to three); they are returned as `shared.watchlist` and shown as *BOTH WANT TO SEE*.

Diminishing returns keep one shared favorite meaningful without four being "4× better". The raw value is calibrated to a 1–99% score. The engine also returns structured highlights that the UI renders in either language, and `suggestFirstDateFilm()` picks a film neither of you has in your Four.

## Design system

MUBI × Swiss International Brutalist cinema. The approved plates live in [`docs/design-reference/`](docs/design-reference/) and [`CLAUDE.md`](CLAUDE.md) locks the rules.

- **Surfaces**: flat matte `#090909` canvas, `#111111` / `#141414` cells, `1px solid #262626` architectural grid lines, `0px` corners. No gradients, glows, blur or shadows.
- **One signal colour**: MUBI cobalt `#0038FF` as solid rectangles only (`87% MATCH`, `BUILD YOUR FOUR →`, `[ LIKE → ]`, the active-tab bar, `SHARED` tags).
- **Three type tiers**: Barlow Condensed 800 uppercase for display (`MEETBOXD`, headlines, dossier names), Geist for body and quotes, Geist Mono uppercase (`#8A8A8E`, tabular) for every piece of metadata (`WONG KAR-WAI · 2000`, `01 /`, `[ DISCOVER · 14 ]`).
- **Landing**: masthead, a headline measured to fill the full width on one line, a 1px-split showcase (portrait + `01 / NAME` bar + cobalt match block | four framed posters + quote + cobalt CTA), and a `NOW SCREENING` strip of real 16:9 trailer frames from IMDb.
- **Discover**: on desktop a full-viewport two-column dossier (person | taste: Four Favorites with `SHARED` tags, hot take, flat overlap bars, grayscale auteur portraits, Double Feature invite) above a fixed 4-cell action bar `[ ← PASS ] [ ↑ DOUBLE FEATURE ] [ FULL DOSSIER ] [ LIKE → ]`; on mobile the same dossier scrolls vertically and swipes horizontally. The next dossier waits underneath, preloaded, and is revealed as the top one slides off (no tilt: a document leaving the desk).
- **Motion** (Emil Kowalski): 1:1 drag tracking, velocity-seeded springs on release, ease-out `cubic-bezier(0.23,1,0.32,1)` at 140–340ms, grid cells darken on press instead of scaling, reduced motion respected.
- Repo-local skills and agents in `.claude/` (see `CLAUDE.md`).

## Supabase

Full guide: [`DEPLOYMENT.md`](DEPLOYMENT.md).

1. Create a project and run [`supabase/schema.sql`](supabase/schema.sql) (tables `profiles`, `swipes`, `matches`, `messages`; RLS; realtime; `portraits` storage bucket). It is idempotent and upgrades older schemas in place (watchlists, screening invites).
2. Enable **Auth → Providers → Anonymous sign-ins** (guests) and **Email** (magic link / code, used by `/auth`).
3. Copy `.env.example` to `.env.local` and set:

```bash
NEXT_PUBLIC_DATA_BACKEND=supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=…
```

Portraits are uploaded to the `portraits` bucket (data-URL fallback if it doesn't exist yet).

## Türkçe özet

Meetboxd; sinefillerin portre, Dört Favori, favori yönetmenler, tartışmalı film fikirleri ve "Birlikte İzleyelim" seçimleri üzerinden birbirini keşfedip eşleştiği bir sosyal tanışma uygulamasıdır. Tüm afişler, IMDb kimlikleri, puanlar ve yönetmen portreleri gerçektir. `/api/cinema/search` üzerinden IMDb'deki (ya da `TMDB_API_KEY` tanımlıysa TMDB'deki) herhangi bir film veya yönetmen canlı aranabilir. `npm install && npm run dev` ile anahtar gerekmeden çalışır; `npm run verify:images` tüm görsel adreslerini canlı olarak doğrular. Arayüzde tek tıkla Türkçeye geçebilirsiniz. v1.0 ile gelenler: 160 filmlik arşiv (23 Türk filmi, özgün adlarıyla), Letterboxd `.zip`/`.csv` içe aktarma, Film ve Auteur dosyaları, şehir filtresi, geri alma, `.ics` takvim dosyalı gösterim davetleri, yerinde profil düzenleme, `/u/[kullanıcı]` herkese açık dosya ve 4:5 paylaşım kartı. Ayrıntılar için `OVERNIGHT_REPORT.md`.

*Meetboxd bağımsız bir topluluk projesidir; Letterboxd ile resmi bir bağlantısı yoktur.*
