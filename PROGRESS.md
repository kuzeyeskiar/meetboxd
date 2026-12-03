# Meetboxd v1.0 — Overnight progress

Live checklist for `OVERNIGHT_MASTER_SPEC.md`. Each phase ends with `npm run typecheck && npm test`, a commit and a push to `claude/tender-heisenberg-s4ak6x`.

| Phase | Scope | Status |
| ----- | ----- | ------ |
| 1 | Expanded catalog (160 films), 96 auteurs, 24 bilingual profiles, Turkish casing | ✅ Done |
| 2 | Letterboxd `.zip` / `.csv` importer + onboarding/profile panel + demo export | ⏳ Next |
| 3 | `/archive` Screening Room, Film Dossier, Auteur Dossier, 4-tab nav | ☐ |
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
