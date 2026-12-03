# Meetboxd v1.0 — Overnight progress

Live checklist for `OVERNIGHT_MASTER_SPEC.md`. Each phase ends with `npm run typecheck && npm test`, a commit and a push to `claude/tender-heisenberg-s4ak6x`.

| Phase | Scope | Status |
| ----- | ----- | ------ |
| 1 | Expanded catalog (160 films), 96 auteurs, 24 bilingual profiles, Turkish casing | ✅ Done |
| 2 | Letterboxd `.zip` / `.csv` importer + onboarding/profile panel + demo export | ✅ Done |
| 3 | `/archive` Screening Room, Film Dossier, Auteur Dossier, 4-tab nav | ⏳ Next |
| 4 | Watchlist overlap, city filter, undo, keyboard HUD | ☐ |
| 5 | Screening invites (`.ics`), icebreakers, unmatch, match search/sort | ☐ |
| 6 | In-place profile editor, JSON backup, `/u/[username]`, 4:5 dossier PNG | ☐ |
| 7 | Supabase completeness, `/auth`, OG image, manifest, `DEPLOYMENT.md` | ☐ |
| 8 | 90+ tests, image audit, lint/build, visual QA, `OVERNIGHT_REPORT.md` | ☐ |

## Phase 1 — Expanded world & Turkish cinema catalog

- `data/films.ts`: **86 → 160 films.** 74 additions (24 Turkish, 50 world arthouse/cult), each resolved against IMDb's public suggestion index: real `tt…` id, IMDb display title, year, Amazon-CDN poster (all `200 OK`). 26 new hand-checked 16:9 trailer stills (contact sheet reviewed: no title cards, burned-in subtitles or promo art).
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
