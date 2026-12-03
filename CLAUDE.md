# Meetboxd — Project & Art Direction Instructions (Cloud & Local)

Meetboxd is a cinephile social & dating web app built with a strict **MUBI × Swiss International Brutalist Cinema** visual system.

## 1. Visual Ground Truth (MUST READ FIRST)
Before touching ANY UI, CSS, font, or layout file, **open and visually inspect BOTH approved reference mockups** using `Read`:
1. `docs/design-reference/landing-reference.jpg` — Approved Landing Page architecture & typography.
2. `docs/design-reference/discover-reference.jpg` — Approved Discover (`/discover`) full-viewport architectural dossier layout.

Also consult the design-engineering and anti-AI-slop skills in `.claude/skills/` (`genjutsu`, `taste-skill`, `emil-design-eng`, `make-interfaces-feel-better`, `animate`, `gestures`, `mobile-native`, `break-ui`, `fix-layout-shift`). Note: where any generic skill mentions serif fonts, amber palettes, or rounded cards, **the visual rules below and `docs/design-reference/*.jpg` strictly override them.**

## 2. Locked Design System (Zero Deviation)
- **Surfaces (100% Flat Matte — ZERO Gradients / ZERO Glows / ZERO Glassmorphism):**
  - Primary canvas: `#090909` (pure matte carbon black)
  - Elevated cell / secondary fill: `#111111` / `#141414`
  - Structural grid lines: `1px solid #262626` (hover/emphasis: `#3A3A3A`)
  - **BANNED:** radial glows, ambient halos, `backdrop-blur` frosted pills, copper/amber/brown/gold hues, drop shadows, and rounded SaaS/Tinder pill cards (`rounded-3xl`, `rounded-full` pills). Use sharp **`0px` architectural corners** (at most `2px` where strictly necessary) like a 35mm contact sheet.
- **Single Signal Accent Color:**
  - **MUBI Cobalt Blue: `#0038FF`** (hover `#1A4DFF`, text on accent `#FFFFFF`) — 100% flat solid rectangular blocks (`87% MATCH`, `BUILD YOUR FOUR ->`, `[ LIKE -> ]`, active tab indicator). Never gradient, never glowing.
- **Typography (3-Tier Swiss Cinema System — ZERO Serif Fonts):**
  - **Display (`--font-display`):** Heavy condensed uppercase grotesque (e.g. `@fontsource/barlow-condensed` 800 / `@fontsource/anton` / `@fontsource/archivo-narrow` 800, tight tracking `-0.02em` to `-0.03em`, tight line-height `0.92`, uppercase) for `MEETBOXD` wordmark, hero display headlines (`FIND SOMEONE WHO STAYS FOR THE CREDITS.`), and profile dossier names (`DEFNE AYDIN, 27`). **Remove Instrument Serif completely.**
  - **Body / Quotes (`--font-sans`):** Crisp geometric grotesque (`@fontsource-variable/geist`, `#F5F5F3`).
  - **Technical Metadata (`--font-mono`):** Uppercase monospace (`@fontsource-variable/geist-mono` or crisp mono stack, `11px–12px`, `letter-spacing: 0.06em`, `tabular-nums`, `#8A8A8E`) for index numbers (`01 /`), cities, film directors + years (`WONG KAR-WAI · 2000`), queue counts, and navigation tags.
- **Layout Architecture (Kill the "Floating Card in Empty Black Void"):**
  - **Landing (`/`):** Match `docs/design-reference/landing-reference.jpg` — full-width `1px` bordered masthead (`MEETBOXD` | `ISTANBUL · 86 FILMS · 58 AUTEURS` | `TR / EN` | white rectangular `ENTER` button), monumental full-width condensed uppercase headline band, 2-column `1px`-divided split showcase (left: flush 35mm portrait + bottom metadata bar with solid `#0038FF` `87% MATCH` block; right: 4 sharp `2:3` posters with monospace director/year + `1px` rule + quote + solid `#0038FF` `BUILD YOUR FOUR ->` button), and bottom `NOW SCREENING · ISTANBUL` film-frame strip.
  - **Discover (`/discover`):** Match `docs/design-reference/discover-reference.jpg` — on desktop (`lg+`), render a **full-viewport 2-column Swiss architectural dossier** (Left column: flush portrait + `DEFNE AYDIN, 27` & solid `#0038FF` `87% MATCH` bar + sharp 4-cell grid action bar `[ <- PASS ] [ ^ DOUBLE FEATURE ] [ FULL DOSSIER ] [ LIKE -> ]`; Right column: `1px`-subdivided taste dossier showing Four Favorites `2:3` posters, Hot Take, flat horizontal compatibility bars, Shared Auteurs portraits, and Double Feature film). On mobile (`<lg`), adapt cleanly into a sharp-edged vertical/swipeable brutalist dossier with tactile drag physics and sticky bottom `1px`-grid action bar.
  - Apply the exact same `#090909` + `1px #262626` + `#0038FF` + Condensed Grotesque / Geist / Monospace architectural system across **Onboarding, MatchModal, Matches/Chat, FilterSheet, Profile, and Share Card**.

## 3. Data & Engineering Standards
- Preserve the verified real IMDb/TMDB film catalog (`data/films.ts`), 58 director portraits (`data/taxonomy.ts`), `/api/cinema/search` live search, and 14 Unsplash cinephile portraits (`data/profiles.ts`).
- Follow `AGENTS.md` for Next.js 16 rules. Keep root layout SSR-safe (`0` Next.js dev overlay issues, `0` console errors, `typecheck` + `vitest` + `eslint` + `next build` green).
