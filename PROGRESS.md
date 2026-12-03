# Meetboxd v1.0 — Overnight progress

Live checklist for `OVERNIGHT_MASTER_SPEC.md`. Each phase ends with `npm run typecheck && npm test`, a commit and a push to `claude/tender-heisenberg-s4ak6x`.

| Phase | Scope | Status |
| ----- | ----- | ------ |
| 1 | Expanded catalog (160 films), 96 auteurs, 24 bilingual profiles, Turkish casing | ✅ Done |
| 2 | Letterboxd `.zip` / `.csv` importer + onboarding/profile panel + demo export | ✅ Done |
| 3 | `/archive` Screening Room, Film Dossier, Auteur Dossier, 4-tab nav | ✅ Done |
| 4 | Watchlist overlap, city filter, undo, keyboard HUD | ✅ Done |
| 5 | Screening invites (`.ics`), icebreakers, unmatch, match search/sort | ✅ Done |
| 6 | In-place profile editor, JSON backup, `/u/[username]`, 4:5 dossier PNG | ✅ Done |
| 7 | Supabase completeness, `/auth`, OG image, manifest, `DEPLOYMENT.md` | ✅ Done |
| 8 | 90+ tests, image audit, lint/build, visual QA, `OVERNIGHT_REPORT.md` | ✅ Done |

## Phase 1 — Expanded world & Turkish cinema catalog

- `data/films.ts`: **86 → 160 films.** 74 additions (24 Turkish, 50 world arthouse/cult), each resolved against IMDb's public suggestion index: real `tt…` id, IMDb display title, year, Amazon-CDN poster (all `200 OK`). 26 new hand-checked 16:9 trailer stills (62 in total) (contact sheet reviewed: no title cards, burned-in subtitles or promo art).
- New `Film.originalTitle` (e.g. `Kış Uykusu`, `Ahlat Ağacı`, `Duvara Karşı`), searchable; Turkish films show their original title in the TR interface.
- `data/taxonomy.ts`: **58 → 96 auteurs** with IMDb `nm…` ids and portraits (Derviş Zaim has no IMDb portrait → graceful name-only tile; the verifier skips it).
- `data/profiles.ts`: **14 → 24 profiles**. 10 new bilingual cinephiles across Istanbul (5), Ankara (2) and Izmir (3), including an expat (Linh, Hanoi → Boğaziçi) and a visiting festival programmer (Marcus, Rotterdam). Every profile now has a 3–5 film `watchlist`.
- `lib/locale-text.ts`: Turkish uppercase rule. Cities are translated (`Istanbul` → `İstanbul` → `İSTANBUL`), Turkish names keep `İ` in the English UI (`lang="tr"`), English titles keep `I` in the Turkish UI (`lang="en"`), `upper()` for canvas/ICS text.
- Fixes found on the way: the compatibility score was not symmetric when one profile had two films by the same director (now counted per director); `normalize()` and director lookup now fold `ı`, `İ`, `ł`, `ø`, `æ`, `ß`.
- `npm run verify:images`: **684 URLs, 0 failures.**

## Phase 2 — Letterboxd export importer

- `lib/letterboxd/csv.ts`: RFC 4180 parser (quoted commas, doubled quotes, embedded newlines, CRLF/LF, UTF-8 BOM) + `toCsv`.
- `lib/letterboxd/zip.ts`: zero-dependency ZIP reader (central directory parsed by hand, DEFLATE via the platform `DecompressionStream("deflate-raw")`), plus a tiny writer with CRC-32 for the demo export and tests.
- `lib/letterboxd/importer.ts`: reads the official `.zip` or loose CSVs (`profile`, `ratings`, `diary`, `watched`, `watchlist`, `reviews`, `likes/films`), then:
  - identity from `profile.csv` (name, username, city picked out of `Location`, HTML-free bio);
  - Four Favorites from `Favorite Films` URIs, topped up with the best-rated/liked films when fewer than four;
  - Last Watched = latest **rated** diary entry with its exact half-star;
  - Top Five = next highest-rated, Watchlist = 8 most recently added;
  - top 3 auteurs, 4 genres, 2 eras weighted by rating;
  - catalog matching by title/original title + year (±1), then `resolveImportFilms` swaps misses for live `/api/cinema/search` results with real IMDb posters.
- `lib/letterboxd/demo.ts`: a deterministic 312-entry export for "Toprak Ilgaz" (Kadıköy), zipped on the fly; includes off-catalog films so poster resolution is exercised.
- UI: `[ IMPORT LETTERBOXD .ZIP / .CSV ]` + `[ USE A SAMPLE PROFILE ]` architectural bar on Onboarding, an import row on `/profile`; drag-and-drop zone, `[ LOAD DEMO LETTERBOXD EXPORT ]`, monospace step readout (`PARSED 312 DIARY ENTRIES · 116 RATINGS · 10 WATCHLIST`), result preview, apply. Profile import keeps matches/chats.
- Onboarding now carries `topFive`, `watchlist`, `eras`, `vibes` through edits instead of dropping them.
- 20 new tests (`tests/letterboxd.test.ts`). Browser check: demo import end to end, 0 console errors.

## Phase 3 — Archive, Film Dossiers & Auteur pages

- **Nav:** `[ DISCOVER · N ] · [ ARCHIVE ] · [ MATCHES · N ] · [ PROFILE ]` on desktop; a 4-cell bar on mobile (label over count, so `EŞLEŞMELER` never truncates).
- **`/archive` — The Screening Room** (`components/archive/ArchiveView.tsx`): `[ FILMS ]` / `[ AUTEURS ]` tabs, search across titles, original titles, directors, years and countries; Genre / Era / Country (incl. `★ Turkish cinema`) / Auteur filters as 1px select cells; sort by Most loved, Newest, Oldest, IMDb rating, A–Z. A 1px-ruled contact-sheet grid where every poster carries `04 CINEPHILES` (how many seeds love or watchlist it). 2+ characters also query IMDb live and show `LIVE · BEYOND THE ARCHIVE` results.
- **Universal dossier sheet** (`lib/dossier.tsx` + `components/dossier/*`): any poster anywhere (Landing, Discover, full dossier, Archive, Chat film cards, Match screen) opens the **Film Dossier**; any director opens the **Auteur Dossier**; any person row opens their full dossier. Entries stack with `[ ← BACK ]` and a breadcrumb.
  - Film Dossier: 16:9 still, 2:3 poster, title + original title, year · runtime · country, IMDb rating block, genres, `IN YOUR FOUR`; actions `[ + WATCHLIST ]`, `[ ★ SET AS DOUBLE FEATURE ]`, `[ SEND TO MATCH → ]` (pick a match, the film card is sent and the chat opens); Directed by → auteur; **WHO LOVES THIS FILM** (headshot, relation tags Four Favorites / Top five / Double Feature / Just watched / Watchlist, match %); more from the director; IMDb link.
  - Auteur Dossier: portrait (name slate when IMDb has none), known-for, films in the archive, cinephiles who follow them (named in their three, or a film in their Four).
- `lib/archive.ts` (pure): `whoLoves`, `relationsTo`, `loveCounts`, `followersOf`, `filmsBy` (co-directed credits too), `filterArchive`, `catalogCountries`; 9 tests.
- Store: `toggleWatchlist`, `setDoubleFeature`.
- Sheets now stack correctly: only the top sheet answers `Esc`. Discover ignores a click that ends a drag (a swipe that starts on a poster never opens the dossier) and pauses its shortcuts while a dossier is open.
- Turkish casing reached the new surfaces: breadcrumbs, known-for lists and relation tags carry their own `lang`.

## Phase 4 — Discovery upgrades

- **BOTH WANT TO SEE:** `Profile.watchlist` feeds the compatibility engine: films on both watchlists land in `compat.shared.watchlist`, add a `sharedWatchlist` highlight ("You both want to see About Dry Grasses") and a small capped bonus (+0.015 per film, max 3). Shown as a cobalt-marked line under the Taste Overlap bars and as a Watchlist section (with `BOTH` tags) in the full dossier.
- **City filter:** `Filters.city` (`any` or a city), chips derived from the people in the deck with counts; `sameCity` treats `İstanbul`/`Istanbul`/`istanbul` as one. The masthead readout now reflects the real state (`[ FILTERS: IZMIR · ALL MODES ]`, `[ FİLTRELER · 2 ]` on mobile).
- **Undo:** `undoSwipe` in both repositories, `undoable` + `undoLastSwipe` in the store (`lib/swipes.ts`: the last swipe, unless it became a match). Undone profiles jump back to the top of the deck. `[ ↺ UNDO ]` over the portrait on desktop, a `↺` cell in the mobile action bar, `Z` on the keyboard, and an Undo button on the empty deck.
- **Keyboard HUD:** `[ ? KEYS ]` (or `?`) opens a 1px-ruled monospace cheat-sheet: `← PASS · → LIKE · ↑ DOUBLE FEATURE · SPACE FULL DOSSIER · Z UNDO · ? KEYS · ESC CLOSE`.
- TR terminology aligned (`Birlikte izleyelim` for the Double Feature pick everywhere).
- Tests: 93 passing (city, undo, watchlist bonus + cap).

## Phase 5 — Screening invites & chat

- **`kind: "invite"` messages** (`lib/types.ts`): `ScreeningInvite { films (1–2), format: cinema | mubi | home, venue, when (local YYYY-MM-DDTHH:mm), note, status: pending | accepted }`.
- **Composer** (`InviteSheet`): drafts a double bill from a film you both want to see (or your pick) + their Double Feature, `[ CINEMA ] [ MUBI ] [ HOME ]` format cells, real repertory venues per city (Kadıköy Sineması, Atlas 1948, Büyülü Fener Kızılay, İzmir Sanat …) or free text, date/time defaulting to next Friday 21:00, note.
- **Screening Ticket** in chat: header stub with ticket number, posters + vertical `ADMIT TWO` stub, numbered programme, FORMAT / WHEN / RUNTIME cells (double bill + 20-min intermission), venue, note, status, `[ ACCEPT SCREENING ]` toggle for invites you receive and `[ DOWNLOAD .ICS ]`.
- **`lib/ics.ts`**: RFC 5545 VCALENDAR with a Europe/Istanbul VTIMEZONE, DTSTART/DTEND from the total runtime, escaped TEXT, 75-octet UTF-8 line folding, CONFIRMED/TENTATIVE status and a 1-hour alarm.
- **Demo replies**: matches answer an invite in character (they recognise their own favourites, react to the exact pairing, and to the format/venue), then accept it; after a few messages they send *you* a ticket for their Double Feature. Film titles in replies follow the UI language (Turkish films by their original title in TR).
- **Icebreakers**: three chips, most specific first: a film in both Fours (or one that matters to both), a film on both watchlists ("We both still haven't seen About Dry Grasses. Cinema or MUBI?"), a shared auteur, then their hot take.
- **Unmatch** with a confirmation strip (`[ KEEP ] [ CONFIRM UNMATCH ]`); conversations and pending simulated replies go with it, the swipe stays so they don't return to the deck.
- **Match list**: search by name/username and `ALL · UNREAD · DOUBLE FEATURE ★` tabs with counts; invite previews in the list.
- Tests: 108 passing (`tests/invite.test.ts`: helpers, ICS, simulator, icebreakers).

## Phase 6 — Profile editor, public dossier & share cards

- **`/profile` edits in place** (`components/profile/ProfileEditor.tsx`): ten numbered 1px rows (Identity & portrait upload, Looking for, Four Favorites, Top five, Watchlist, Favorite directors, Genres, Hot take, Last watched + half-star rating, Double Feature + note). `[ EDIT ]` opens the editor inside the row, `[ SAVE → ]` writes only that part (validation as in onboarding); matches and chats are never touched. The step-by-step onboarding editor is still one link away.
- **JSON backup** (`lib/backup.ts`): `[ EXPORT JSON BACKUP ]` / `[ IMPORT JSON BACKUP ]` with format + version checks, tolerant of older backups and malformed rows; `restore()` in both repositories (local restores everything; Supabase restores what you own).
- **`/u/[username]`** (`components/public/PublicDossier.tsx`): a read-only Cinephile Taste Dossier for any seed (`/u/defne` or `/u/defnefilms`) or your own username; the CTA adapts: build your Four (visitor) · see full compatibility (member, opens the dossier sheet) · edit (you). Top five, watchlist, last watched, Letterboxd link, `THIS IS YOUR PUBLIC DOSSIER` tag on your own.
- **Share cards** (`lib/share-card.ts`, 1080×1350):
  - *Match Card* now carries the films you share in the cobalt band; downloadable from the match screen and from the chat intro (`[ MATCH CARD .PNG ]`).
  - *Personal Taste Dossier*: `MEETBOXD // DOSSIER`, portrait, name + city · mode, hot take, Four Favorites with `DIRECTOR · YEAR`, three auteurs (grayscale), cobalt tagline footer. `[ DOWNLOAD 4:5 DOSSIER PNG ]` + public link + copy on `/profile`.
  - All canvas text goes through `upper()` with the right language (`DENİZ`, `İSTANBUL`).
- Tests: 112 passing (`tests/backup.test.ts`).

## Phase 7 — Supabase, auth, OpenGraph & PWA

- **Local stays default**: no env vars → everything above works offline-first in the browser.
- **`supabase/schema.sql`** (idempotent upgrade): `profiles.watchlist jsonb` (≤ 8, shape check), `message_kind` + `'invite'`, `messages.invite jsonb` with a kind/payload check written against `kind::text` (safe in the same transaction that adds the enum value), a column-level `update (invite)` grant + "participants answer invites" policy, the existing swipe delete (Undo) and match delete (Unmatch) policies, and a public `portraits` Storage bucket with per-user `<uid>/` write policies.
- **`lib/services/supabase-*`**: one shared client (`supabase-client.ts`) for the repository and `/auth`; pure row mappers (`supabase-mappers.ts`, unit-tested) for watchlist and invites; the repository now supports `undoSwipe`, `unmatch`, `updateInvite`, `restore`, portrait upload to Storage (data-URL fallback), and realtime for new/updated messages (accepted invites), new matches and unmatches.
- **`/auth`**: local mode explains where data lives and how to switch; with Supabase: status (guest / email), Email magic link + 6-digit code, one-tap guest session, link an email to a guest without losing data, sign out. `/profile` links to it from the Storage row.
- **OpenGraph** (`app/opengraph-image.tsx`, 1200×630, Barlow Condensed via `next/og`, prerendered), **apple-icon** (180×180), **`app/manifest.ts`** (standalone, `#090909`), `metadataBase` + Twitter card metadata.
- **`DEPLOYMENT.md`**: 3-minute Vercel + Supabase (+ optional `TMDB_API_KEY`) guide.
- `next build`: clean; `/opengraph-image` and `/apple-icon` static. Tests: 117 passing.

## Phase 8 — Gates, QA & report

- **Tests:** 119 passing + the live image test = 120 in 13 files (catalog & auteurs, Turkish casing, Letterboxd CSV/ZIP/extraction/resolution, archive graph, compatibility v2 incl. watchlist, filters v2 incl. city/vibes/undo, invites/ICS/simulator/icebreakers, backup, Supabase mappers, EN↔TR key + arity parity).
- **`npm run verify:images`:** 684 URLs (posters, stills, director and profile portraits, original + CDN-sized), **0 failures**.
- **`npm run lint`** 0 errors / 0 warnings · **`npm run typecheck`** 0 errors · **`npm run build`** clean (`/opengraph-image`, `/apple-icon` static; `/matches/[id]`, `/u/[username]` partial prerender) · production smoke test: 0 console errors.
- **Banned tokens** (`font-serif`, `Instrument`, `amber`, `backdrop-blur`, `rounded-full`, `rounded-3xl`, `shadow-`) in `app/` + `components/`: **0**.
- **Playwright sweep:** 9 routes × {1440×900, 390×844, 375×667} × {EN, TR} + the match screen on mobile = 58 checks: **0 console errors, 0 dev-overlay issues, 0 broken images (1,392 loaded), 0 horizontal overflow (measured against the device width), 0 touch targets under 44px**. Interactive flows re-run: Letterboxd demo import, archive → Film → Auteur dossier, drag-vs-click guard, undo + keys HUD + city filter, screening invite + acceptance, profile edit + 4:5 PNG export, public dossier as visitor.
- Fixes from QA: responsive grids without a base track grew to their widest child on phones (now `grid-cols-1`), mobile masthead/nav fit down to 320px, 44px touch targets on coarse pointers, file extensions and venue names cased correctly in Turkish, flex-collapsed spaces in the landing caption, onboarding header and photo-button wrapping.
