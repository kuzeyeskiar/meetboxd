# MEETBOXD — AUTONOMOUS OVERNIGHT MASTER EXECUTION SPEC (v1.0 COMPLETE)

> **EXECUTION MODE: 100% AUTONOMOUS · ZERO QUESTIONS · ZERO HUMAN INTERVENTION**
> The user (Kuzey) is asleep while this runs. You have **full executive, product, copywriting (EN + TR), design-engineering, and architectural authority** to take Meetboxd from its current prototype state to a **complete, flagship v1.0 product**.

---

## 0. NON-NEGOTIABLE AUTONOMOUS OPERATING RULES

1. **NEVER STOP TO ASK QUESTIONS:**
   - Do NOT ask "Should I proceed?", "Which option do you prefer?", or wait for confirmation at any point.
   - Whenever an edge case or ambiguity arises, make the cleanest, highest-craft engineering decision aligned with `CLAUDE.md` and document it in `OVERNIGHT_REPORT.md`.
2. **NEVER PROPOSE NEW CLOUD ENVIRONMENT / HOST CHANGES:**
   - Proposing an environment change pauses the cloud container waiting for manual approval while the user sleeps.
   - Work strictly within the **existing `meetboxd` environment allowlist** (IMDb suggestion API, `m.media-amazon.com`, TMDB, `images.unsplash.com`, npm registry, GitHub). If any optional external URL fails `200 OK`, drop or replace it with a verified `200 OK` URL from the allowed CDNs.
3. **PHASE-BY-PHASE CHECKPOINT COMMITS & PUSHES:**
   - Maintain a live `PROGRESS.md` file in the repo root listing Phases 1–8.
   - At the end of **every single phase**, run `npm run typecheck && npm test`, update `PROGRESS.md`, `git commit`, and **`git push origin claude/tender-heisenberg-s4ak6x`**. Never hoard uncommitted work across phases.
4. **STRICT MUBI × SWISS BRUTALIST DESIGN LOCK (`CLAUDE.md`):**
   - Every new screen, modal, badge, button, input, ticket, and canvas export MUST strictly obey `docs/design-reference/landing-reference.jpg`, `docs/design-reference/discover-reference.jpg`, and `CLAUDE.md`:
     - **Surfaces:** Flat matte `#090909` + `#111111` / `#141414` ONLY.
     - **Grid & Corners:** `1px solid #262626` structural grid lines, `0px` sharp corners.
     - **Accent:** Single flat solid electric MUBI Cobalt Blue (`#0038FF`).
     - **Typography:** Barlow Condensed 800 uppercase display + Geist sans + Geist Mono uppercase metadata (`#8A8A8E`).
     - **BANNED FOREVER:** Serif fonts, amber/orange/gold/copper colors, radial glows, gradients, drop shadows, `backdrop-blur`, circular percentage rings, and `rounded-full` / `rounded-3xl` pills/cards.
5. **TURKISH TYPOGRAPHY & BILINGUAL PARITY (`EN` + `TR`):**
   - Every single new UI string, seed profile, prompt, error state, and empty state must have natural, cinephile-native **English (`lib/i18n/en.ts`)** and **Turkish (`lib/i18n/tr.ts`)** translations with 100% key parity.
   - **Turkish Uppercase Rule:** Audit the codebase and ensure Turkish display/monospace uppercase text handles `İ/ı` and `Ş/Ğ/Ü/Ö/Ç` cleanly (use CSS/JS locale-aware `lang={locale}` / `toLocaleUpperCase(locale === "tr" ? "tr-TR" : "en-US")` so `"İstanbul"` never renders as broken `"ISTANBUL"` in `TR` mode while keeping `"ISTANBUL"` clean in `EN` mode).

---

## PHASE 1 — EXPANDED WORLD & TURKISH CINEMA CATALOG + 24 CINEPHILE PROFILES

1. **Expand `data/films.ts` from 86 to 140+ Verified Films:**
   - Keep all 86 existing verified films intact.
   - Add **55+ essential Turkish & World arthouse/cult films** that real cinephiles in Istanbul/Ankara/Izmir actually bond over, including:
     - **Turkish Cinema:** *Kış Uykusu (Winter Sleep)*, *Bir Zamanlar Anadolu'da (Once Upon a Time in Anatolia)*, *Uzak (Distant)*, *Ahlat Ağacı*, *Kuru Otlar Üstüne (About Dry Grasses)*, *Masumiyet (Innocence)*, *Kader*, *Yol*, *Duvara Karşı (Head-On)*, *Yaşamın Kıyısında (The Edge of Heaven)*, *Mustang*, *Kurak Günler (Burning Days)*, *Kelebekler (Butterflies)*, *Sevmek Zamanı (Time to Love)*, *Susuz Yaz*, *Tabutta Rövaşata*, *Kosmos*, *Babam ve Oğlum*.
     - **Modern & Cult World Cinema:** *La Chimera*, *Perfect Days*, *Decision to Leave*, *Anatomy of a Fall*, *The Zone of Interest*, *Drive My Car*, *The Worst Person in the World*, *Close-Up*, *Taste of Cherry*, *A Separation*, *La Haine*, *Before Sunrise*, *Before Sunset*, *Eternal Sunshine of the Spotless Mind*, *Possession (1981)*, *Cure (1997)*, *Love Exposure*, *fallen classics / festival favorites*.
   - Resolve **every** added film against IMDb's public suggestion endpoint so each has a verified real `imdbId` (`tt…`), real `200 OK` Amazon CDN `posterUrl`, accurate `year`, `director`, `runtime`, `country`, `genres`, and (where available) verified clean `1920x1080` `still` frame.
2. **Expand `data/taxonomy.ts` Directors:**
   - Add Turkish & international auteurs (Nuri Bilge Ceylan, Zeki Demirkubuz, Fatih Akın, Metin Erksan, Emin Alper, Abbas Kiarostami, Asghar Farhadi, Joachim Trier, Kiyoshi Kurosawa, Ryusuke Hamaguchi, Alice Rohrwacher, etc.) with verified IMDb `nm…` IDs, real `200 OK` portraits (or graceful fallback if IMDb lacks a portrait), and 2–3 signature films.
3. **Expand `data/profiles.ts` from 14 to 24 Distinct Bilingual Profiles:**
   - Span **Istanbul, Ankara, Izmir** (plus a couple of visiting festival/expat cinephiles) so city filtering feels genuinely alive.
   - Every profile must have a unique, verified `200 OK` Unsplash editorial portrait, `favorites` (4), `topFive`, `watchlist` (3–5 films they want to see next!), `directors`, `hotTake` (EN + TR), `lastWatched`, `doubleFeature`, and distinct `persona` chat lines (EN + TR).

---

## PHASE 2 — LETTERBOXD EXPORT IMPORTER (CSV + `.ZIP` ARCHIVE)

Build a first-class, zero-API-key **Letterboxd Data Importer** in `lib/letterboxd/`:
1. **Supported Inputs (`lib/letterboxd/importer.ts`):**
   - Official Letterboxd export `.zip` file (unpack client-side using a tiny standard library like `fflate`, or pure JS ZIP central-directory + `DecompressionStream("deflate-raw")` with zero heavy native deps) OR individual `.csv` files (`profile.csv`, `ratings.csv`, `diary.csv`, `watched.csv`, `watchlist.csv`, `likes/films.csv`).
   - Robust RFC-4180 CSV parser handling quoted commas, newlines, UTF-8 BOM, and Letterboxd's exact headers (`Date,Name,Year,Letterboxd URI,Rating`, `Given Name,Family Name,Bio,Location,Favorite Films`, etc.).
2. **Intelligent Taste Extraction:**
   - Map `profile.csv` → `displayName`, `city` (`Location`), `bio`, `letterboxd` username, and `favorites` (matching Letterboxd URIs / Title+Year).
   - If `profile.csv` lacks 4 favorites, auto-select top 5-star / 4.5-star films from `ratings.csv` + `likes/films.csv`.
   - Map latest rated entry in `diary.csv` → `lastWatched` (preserving exact `0.5–5.0` half-star rating).
   - Map remaining highest-rated films → `topFive` (up to 5).
   - Map `watchlist.csv` → `watchlist` (up to 8 films).
   - Infer top 3 `directors`, top `genres`, and favorite `eras` from the user's highest-rated matched films.
   - Resolve imported `(title, year)` pairs against `FILMS` catalog first, then batch-resolve top picks (Four Favorites, Top Five, Last Watched, Watchlist) through `/api/cinema/search` so even non-catalog films get real IMDb posters!
3. **UI Integration (Onboarding + Profile):**
   - Add an architectural `[ IMPORT LETTERBOXD .ZIP / .CSV ]` panel on Onboarding (right alongside "Use sample profile") AND on `/profile`, complete with drag-and-drop zone, clear step-by-step progress readout in Geist Mono (`PARSED 312 DIARY ENTRIES · MAPPED 4 FAVORITES · 3 AUTEURS`), AND a 1-click **`[ LOAD DEMO LETTERBOXD EXPORT ]`** button so anyone testing without a `.zip` on hand can experience the full import pipeline immediately!

---

## PHASE 3 — ARCHIVE / SCREENING ROOM (`/archive`), FILM DOSSIERS & AUTEUR PAGES

Make the cinema graph genuinely browsable across the whole app:
1. **Top Navigation Upgrade (`AppNav`):**
   - Desktop tabs: `[ DISCOVER · N ]` · `[ ARCHIVE ]` · `[ MATCHES · N ]` · `[ PROFILE ]` (compact clean mobile bottom bar with 4 cells: Discover, Archive, Matches, Profile).
2. **`/archive` — The Screening Room Explorer (`app/(app)/archive/page.tsx`):**
   - Brutalist architectural catalog explorer for all 140+ curated films + live `/api/cinema/search` mode + Auteur index tab (`[ FILMS ]` / `[ AUTEURS ]`).
   - Filter by Genre, Era, Country/Turkish Cinema, or Auteur; sort by Year, Rating, or Most-Loved by Meetboxd members.
   - Each poster cell shows how many local cinephiles love or watchlist that film (`04 CINEPHILES`).
3. **Interactive Film Dossier Sheet / Route (`/films/[id]` or universal `FilmDossierSheet`):**
   - Clicking **any** film poster anywhere in the app (Landing, Discover, Archive, Profile, Chat) opens the **Film Dossier**:
     - `16:9` still header (when available) + crisp `2:3` poster, title, year, runtime, country, IMDb rating, director link, genres.
     - **`WHO LOVES THIS FILM`** section: lists every candidate profile who has this film in their Four Favorites, Top Five, Double Feature, or Watchlist — showing their headshot, match %, and `[ VIEW DOSSIER -> ]`.
     - Quick user actions when signed in: `[ + WATCHLIST ]`, `[ SET AS DOUBLE FEATURE ]`, or `[ SEND TO MATCH ]`.
4. **Interactive Auteur Dossier Sheet / View:**
   - Clicking any director name/portrait opens the Auteur Dossier: portrait, signature films in catalog, and all local cinephiles who follow that director.

---

## PHASE 4 — UPGRADED DISCOVERY, WATCHLIST OVERLAP, CITY FILTER & KEYBOARD HUD

1. **Watchlist Overlap ("BOTH WANT TO SEE"):**
   - Add `watchlist?: Film[]` to `Profile` (`lib/types.ts`, `supabase/schema.sql`, `local-repository.ts`, `supabase-repository.ts`).
   - Update `lib/compatibility.ts` so shared watchlist films contribute a bonus and appear in `compat.shared.watchlist` — giving matches an instant "let's go watch this together" hook!
   - Surface shared watchlist items cleanly inside `Dossier` / `ProfileDetail`.
2. **City Filter & Richer Filter Sheet (`FilterSheet.tsx` & `lib/filters.ts`):**
   - Add `city: string` (`"any"` or specific cities derived from candidates: `Istanbul`, `Ankara`, `Izmir`, etc.) to `Filters`.
   - Update the top masthead `[ FILTERS: … ]` readout so when a city/mode/genre filter is active it reflects the real state accurately (e.g. `ISTANBUL · ALL MODES`).
3. **Rewind (Undo Last Swipe) & Saved Bookmarks:**
   - Add `[ ↺ UNDO ]` support (`undoLastSwipe` in `store.tsx` + `local-repository.ts` + `supabase-repository.ts` when last swipe wasn't a mutual match, or cleanly revert last pass) wired to a crisp button and `Z` keyboard shortcut.
4. **Brutalist Keyboard Shortcuts HUD:**
   - Small `[ ? KEYS ]` toggle on desktop `/discover` revealing a crisp `1px`-ruled monospace cheat-sheet (`← PASS` · `→ LIKE` · `↑ DOUBLE FEATURE` · `SPACE FULL DOSSIER` · `Z UNDO`).

---

## PHASE 5 — INTERACTIVE DOUBLE FEATURE SCREENING INVITES & UPGRADED CHAT

Turn Matches & Chat from a basic text box into a real cinephile date-planning experience:
1. **Structured Screening Invite Message (`kind: "invite"`):**
   - Extend `Message` (`lib/types.ts` & `supabase/schema.sql`) with `kind: "text" | "film" | "invite"` and `invite?: ScreeningInvite`:
     - `films: [Film, Film]` (or 1–2 films: e.g. a Double Feature pairing one of your favorites/watchlist picks with one of theirs!)
     - `format: "cinema" | "mubi" | "home"` (*Sinema Salonu — Kadıköy / Beyoğlu*, *MUBI Simultaneous Watch*, *35mm Marathon*)
     - `when: string` (e.g. `"Friday · 21:00"`)
     - `note?: string`
     - `status: "pending" | "accepted"`
   - Render as a razor-sharp brutalist **Screening Ticket** inside `ChatView` with real `2:3` poster(s), monospace screening metadata, `[ ACCEPT SCREENING ]` state toggle, and a **`[ DOWNLOAD .ICS ]`** calendar export button (`lib/ics.ts`)!
   - In demo mode (`lib/conversation.ts`), when the user sends a Screening Invite, have the matched cinephile respond in-character (EN/TR) accepting or reacting enthusiastically to the specific film pairing!
2. **Smart Contextual Icebreakers & Match Management:**
   - Display 3 clickable brutalist icebreaker chips when a chat opens (referencing exact shared films, shared auteurs, shared watchlist film, or playful debate on their `hotTake`).
   - Add `[ UNMATCH ]` action (with confirmation step) and search/sort in `MatchList` (`All`, `Unread`, `Double Feature ★`).

---

## PHASE 6 — IN-PLACE PROFILE EDITOR, PUBLIC TASTE DOSSIER (`/u/[username]`) & SHAREABLE RECEIPT

1. **Full In-Place Profile Editor on `/profile` (`ProfileView.tsx`):**
   - Allow editing every section cleanly in-place (Identity & Portrait upload, Mode, Four Favorites, Top Five, Watchlist, Favorite Directors, Hot Take, Last Watched + star rating, Double Feature + note, Letterboxd `.zip`/`.csv` import) without wiping matches/chats!
   - Add **`[ EXPORT JSON BACKUP ]`** and **`[ IMPORT JSON BACKUP ]`** so local demo users never lose their data.
2. **Shareable Public Taste Dossier Route (`/u/[username]`):**
   - Renders a clean, read-only MUBI brutalist **Cinephile Taste Dossier** for the current user or any seed profile username (`/u/defne`, `/u/...`) with a CTA to check compatibility!
3. **Upgraded Brutalist Canvas Share Cards (`lib/share-card.ts`):**
   - Support **two** crisp high-res PNG exports (`0px` corners, `#090909` matte black, `1px #262626` grid, `#0038FF` cobalt blocks, real CORS-safe posters & portraits):
     1. **Match Card** (inside `MatchModal` & `ChatView`): both portraits + match % + shared films.
     2. **Personal Taste Dossier Card (`1080×1350` 4:5 Instagram Story/Post)** on `/profile`: user's portrait, `MEETBOXD // DOSSIER`, Four Favorites `2:3` posters, 3 Auteurs, and Hot Take — downloadable in 1 click (`[ DOWNLOAD 4:5 DOSSIER PNG ]`).

---

## PHASE 7 — PRODUCTION SUPABASE AUTH + STORAGE + REALTIME & PWA / OG POLISH

1. **Dual-Mode Backend Completeness (`local` default, `supabase` production-ready):**
   - Keep `NEXT_PUBLIC_DATA_BACKEND=local` working 100% out-of-the-box with zero env vars.
   - Upgrade `supabase/schema.sql` idempotently (`alter table ... add column if not exists`) for `watchlist jsonb default '[]'::jsonb`, `invite jsonb` on `messages`, `'invite'` enum value on `message_kind`, `delete` policy on `swipes` (for Undo), and optional `portraits` storage bucket policies.
   - Add a clean brutalist `/auth` route + account status panel on `/profile`: when `supabase` mode is active, users can sign in with **Email Magic Link / OTP** OR continue with 1-click **Guest (Anonymous)** session and later link their email; in `local` mode `/auth` clearly explains local mode and links straight to Onboarding/Profile.
   - Update `lib/services/supabase-repository.ts` to support `watchlist`, `invite` messages, `undoLastSwipe`, `unmatch`, realtime `matches` + `messages` listeners, and Supabase Storage upload (falling back gracefully to downscaled JPEG data URL if bucket isn't created yet).
2. **Dynamic OpenGraph Image, PWA Manifest & Metadata:**
   - `app/opengraph-image.tsx` using `next/og` (`ImageResponse`) rendering a stark `#090909` + `#0038FF` MUBI brutalist `1200×630` OpenGraph card (`MEETBOXD — FIND SOMEONE WHO STAYS FOR THE CREDITS.`).
   - `app/manifest.ts` for clean home-screen PWA installation (`#090909` theme/background).
   - `DEPLOYMENT.md` with step-by-step 3-minute Vercel + Supabase + optional `TMDB_API_KEY` setup guide.

---

## PHASE 8 — EXHAUSTIVE TESTS, 100% LIVE IMAGE AUDIT, VISUAL QA & `OVERNIGHT_REPORT.md`

Before finishing, run and pass **EVERY** gate below with **ZERO** warnings or failures:

1. **Automated Unit & Integration Tests (`npm test`):**
   - Expand Vitest suite to **90+ tests** covering:
     - Expanded film & director catalog integrity (unique IDs, valid years, valid genres, Turkish cinema presence)
     - Letterboxd CSV & `.zip` importer (UTF-8 Turkish chars, quoted fields, missing columns, auto-favorites fallback)
     - Compatibility v2 (favorites, topFive, watchlist overlap, directors, genres, eras)
     - Filters v2 (city, mode, minScore, genres, eras, vibes)
     - Screening invite `.ics` generator & simulated conversation replies
     - Complete `EN` ↔ `TR` dictionary key & function-signature parity
2. **100% Live Network Image Verification (`npm run verify:images`):**
   - Verify **every single** catalog poster, 16:9 trailer still, director portrait, and all 24 seed profile portraits return **`200 OK`** in both original and resized CDN URLs. Fix or replace any `404`/`403` immediately until **0 failures**.
3. **Static & Production Build Gates:**
   - `npm run lint` → 0 errors, 0 warnings
   - `npm run typecheck` → 0 errors
   - `npm run build` → clean production build
   - Zero banned visual tokens (`font-serif`, `Instrument`, `amber`, `backdrop-blur`, `rounded-full`, `rounded-3xl`, `shadow-`) anywhere in `app/` or `components/`.
4. **Full Playwright Multi-Viewport Visual QA (`visual-qa-critic` + `break-ui`):**
   - Walk **every route** (`/`, `/onboarding` + Letterboxd demo import, `/discover`, `/archive` + Film Dossier + Auteur Dossier, `/matches`, `/matches/[id]` + Screening Invite ticket, `/profile` + in-place edit + 4:5 PNG export, `/u/defne`, `/auth`) on **Desktop (`1440×900`)** and **Mobile (`390×844` + `375×667`)** in both **`EN`** and **`TR`**.
   - Confirm: **0 console errors**, **0 Next.js dev-overlay issues**, **0 broken images (`naturalWidth > 0`)**, **0 horizontal overflow**, **0 text overlaps**, **`>= 44px` touch targets**.
5. **Final Morning Summary (`OVERNIGHT_REPORT.md`) & Final Push:**
   - Write a crisp Turkish summary in `OVERNIGHT_REPORT.md` detailing every shipped feature, test count, verified image count, new routes, and how to test everything locally on `http://localhost:3000`.
   - Final `git status` check (clean tree, no secrets, no temp screenshots committed), commit, and **`git push origin claude/tender-heisenberg-s4ak6x`**.
