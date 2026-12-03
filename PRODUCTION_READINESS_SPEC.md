# MEETBOXD — PRODUCTION READINESS MASTER SPEC (v1.1 LAUNCH-GRADE)

> **EXECUTION MODE: 100% AUTONOMOUS · ZERO QUESTIONS · ZERO HUMAN INTERVENTION**
> Meetboxd v1.0 is feature-complete (`d0b5579`). Your mission is to harden, secure, and complete **every single layer required to launch Meetboxd publicly as a real consumer product** (Vercel + Supabase + real users in Istanbul & worldwide).

---

## 0. AUTONOMOUS OPERATING RULES

1. **NEVER STOP TO ASK QUESTIONS OR PROPOSE NEW CLOUD ENVIRONMENTS:**
   - Work strictly inside the existing `meetboxd` environment. Make all architectural, legal-copy (EN + TR), security, and UX decisions autonomously.
2. **PHASE-BY-PHASE CHECKPOINT PUSHES:**
   - Track Phases 1–7 in `PROGRESS.md` (append a new "Production Readiness v1.1" section).
   - At the end of **every phase**, run `npm run typecheck && npm test`, update `PROGRESS.md`, `git commit`, and **`git push origin claude/tender-heisenberg-s4ak6x`**.
3. **STRICT MUBI × SWISS BRUTALIST DESIGN LOCK (`CLAUDE.md`):**
   - Every new screen (`/legal/*`, `error.tsx`, Toasts, Block/Report modals, Settings, Skeletons) MUST strictly obey `#090909` / `#111111` matte surfaces, `1px solid #262626` structural grid lines, `0px` sharp corners, `#0038FF` MUBI Cobalt Blue, and Barlow Condensed 800 + Geist + Geist Mono.
   - **ZERO** serifs, amber/orange, gradients, glows, `backdrop-blur`, `shadow-`, `rounded-full`, or `rounded-3xl`.
4. **BILINGUAL PARITY (`EN` + `TR`) & TURKISH CASING:**
   - Keep `lib/i18n/en.ts` and `lib/i18n/tr.ts` 100% key-synchronized and use `lib/locale-text.ts` for Turkish `İ/ı` uppercase correctness everywhere.

---

## PHASE 1 — TRUST, SAFETY, BLOCKING, REPORTING & ACCOUNT DELETION

Every real public dating/social app MUST ship with robust safety controls:
1. **Domain & Database Schema (`lib/types.ts`, `supabase/schema.sql`, `local-repository.ts`, `supabase-repository.ts`):**
   - Add `Block` (`blockedId`, `at`) and `Report` (`id`, `targetProfileId`, `matchId?`, `reason: "spam" | "fake" | "harassment" | "inappropriate" | "underage" | "other"`, `details?`, `at`).
   - Add `public.blocks` and `public.reports` tables in `supabase/schema.sql` with strict RLS:
     - Users can insert/read/delete their own `blocks`.
     - Users can insert/read their own `reports` (no one can read reports filed by others).
     - Blocking a user automatically prevents them from seeing your profile or sending new messages (update `profiles` / `messages` policies cleanly & idempotently).
   - Add `public.delete_my_account()` security-definer RPC in `supabase/schema.sql` so an authenticated user can permanently delete their profile, swipes, matches, messages, and storage objects cleanly.
2. **Safety UI (`components/safety/SafetyMenu.tsx`, `ReportSheet.tsx`):**
   - Add brutalist `[ BLOCK ]` & `[ REPORT ]` controls in:
     - `ProfileDetail` (Full Dossier sheet)
     - `ChatView` header (alongside `[ UNMATCH ]`)
     - `/u/[username]` public dossier (when viewing someone else)
   - Blocking immediately removes the person from Discover, Archive "Who loves this film", active Matches, and Messages, and shows a brutalist Toast confirmation.
   - Add a **`BLOCKED ACCOUNTS`** management section in `/profile` settings so users can unblock anyone they blocked.
3. **18+ Gate & Input Validation (`lib/validation.ts`):**
   - Enforce explicit 18+ age validation & confirmation checkbox in Onboarding and `/auth`.
   - Centralize strict input validation & sanitization (trimming, control-character stripping, username format `^[a-z0-9._]{3,20}$`, reserved username blocklist like `admin`, `auth`, `archive`, `discover`, `matches`, `profile`, `legal`, `api`, safe URL checks for `photo` / `posterUrl`).
   - Add **Delete Account / Erase Data** with typed confirmation (`DELETE` / `SİL`) in `/profile`.

---

## PHASE 2 — SECURITY HEADERS, API RATE LIMITING, HEALTH CHECK & ENV VALIDATION

1. **HTTP Security Headers (`next.config.ts`):**
   - Add `headers()` returning production security headers across all routes:
     - `X-Frame-Options: DENY`
     - `X-Content-Type-Options: nosniff`
     - `Referrer-Policy: strict-origin-when-cross-origin`
     - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
     - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
     - `Content-Security-Policy`: well-crafted CSP allowing `'self'`, `'unsafe-inline'` (needed for Next.js inline hydration scripts/styles), `img-src 'self' data: blob: https://m.media-amazon.com https://image.tmdb.org https://images.unsplash.com https://*.supabase.co`, `connect-src 'self' https://*.supabase.co wss://*.supabase.co`, `font-src 'self' data:`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`. **Test thoroughly in `next start` + Playwright to verify ZERO CSP violation console errors!**
2. **Sliding-Window Rate Limiter (`lib/rate-limit.ts`) on `/api/cinema/search`:**
   - Implement a clean, memory-bounded sliding-window IP rate limiter (e.g. `60 req / 60s` per IP extracted from `x-forwarded-for` / `x-real-ip`) returning `429 Too Many Requests` with `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers.
   - Add input validation & safe error handling (never leak stack traces or upstream API keys in API responses).
3. **Health Check Endpoint (`app/api/health/route.ts`):**
   - `GET /api/health` returning `200 OK` JSON (`{ status: "ok", app: "meetboxd", version, backend: "local" | "supabase", tmdb: boolean, timestamp }`) with `Cache-Control: no-store` for uptime monitors.
4. **Typed Environment Configuration (`lib/env.ts`):**
   - Validate optional `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_DATA_BACKEND`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `TMDB_API_KEY`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_SENTRY_DSN` with helpful structured diagnostics (never crashing local mode).

---

## PHASE 3 — ERROR BOUNDARIES, TOAST SYSTEM, OFFLINE RESILIENCE & LOADING SKELETONS

1. **Global & Route Error Boundaries:**
   - Build `app/error.tsx`, `app/global-error.tsx`, and `app/(app)/error.tsx` in strict MUBI brutalist style: error reference code, clear EN/TR message, `[ TRY AGAIN ]`, `[ RETURN TO ARCHIVE / HOME ]`.
2. **Brutalist Toast Notification Bus (`components/ui/Toast.tsx` & `lib/toast.tsx`):**
   - Sharp `0px` corners, `#111111` surface, `1px #262626` border, `#0038FF` left stripe for info/success, `#E1251B` left stripe for destructive/error, accessible `role="status"` / `aria-live="polite"`, auto-dismiss + manual `[ × ]`.
   - Wire into: profile save, photo upload error, Letterboxd import complete, link copied, PNG downloaded, JSON backup exported/imported, block/report submitted, unmatch, undo swipe, and API/Supabase failures (zero silently swallowed errors!).
3. **Offline Detection Banner (`components/layout/OfflineBanner.tsx`):**
   - Subscribes to browser `online`/`offline` events; shows a crisp `1px`-bordered monospace bar (`OFFLINE // LIVE SEARCH & SYNC PAUSED`) when disconnected.
4. **Brutalist Loading Skeletons:**
   - Add `loading.tsx` files for `app/(app)/discover/`, `app/(app)/archive/`, `app/(app)/matches/`, `app/(app)/profile/` using crisp `1px`-ruled structural grid placeholders (no bubbly glowing cards).

---

## PHASE 4 — LEGAL, PRIVACY (KVKK + GDPR), COMMUNITY GUIDELINES & SEO

1. **Bilingual Legal & Trust Pages (`app/legal/`):**
   - `/legal/privacy` — Privacy Policy & **KVKK Aydınlatma Metni** (explains exact data stored in Local vs Supabase mode, zero third-party ad tracking, right to export JSON, right to delete account).
   - `/legal/terms` — Terms of Service (18+ requirement, acceptable use, independent community project disclaimer for Letterboxd/IMDb/TMDB).
   - `/legal/guidelines` — Cinephile Community Guidelines & **Safe First-Screening Tips** (meeting at public cinema venues like Kadıköy Sineması / Atlas 1948, respecting boundaries, how blocking & reporting work).
   - Shared clean brutalist legal layout with `[ ← BACK ]`, section index, last-updated date, and `TR / EN` toggle.
2. **Footer & Auth Links:**
   - Wire `/legal/privacy`, `/legal/terms`, `/legal/guidelines` cleanly into `Footer.tsx`, `AuthView.tsx`, and `ProfileView.tsx`.
3. **Production SEO Infrastructure:**
   - `app/robots.ts` (allow public routes, disallow `/api/`).
   - `app/sitemap.ts` (generates entries for `/`, `/archive`, `/legal/privacy`, `/legal/terms`, `/legal/guidelines`, and public seed dossiers `/u/[username]`).
   - Add `metadataBase` in `app/layout.tsx` (using `NEXT_PUBLIC_SITE_URL` with safe `https://meetboxd.vercel.app` fallback) and distinct page `title` / `description` metadata on every route.

---

## PHASE 5 — PRIVACY SETTINGS, USERNAME AVAILABILITY, ACCESSIBILITY & TELEMETRY HOOKS

1. **Privacy & Discovery Controls (`Profile` & `supabase/schema.sql`):**
   - Add `isPublic?: boolean` (default `true` — controls whether `/u/[username]` is publicly visible or returns a clean "PRIVATE DOSSIER" state) and `isDiscoverable?: boolean` (default `true` — pauses appearing in Discover decks without losing existing matches).
   - Add a dedicated **`PRIVACY & ACCOUNT`** settings block on `/profile` with:
     - Public Dossier visibility toggle
     - Discovery Pause toggle
     - Blocked Accounts list with `[ UNBLOCK ]`
     - Danger Zone: `[ DELETE ACCOUNT / ERASE ALL DATA ]`
2. **Live Username Availability Check:**
   - Add `isUsernameAvailable(username: string): Promise<boolean>` to `MeetboxdRepository` (checks reserved list + seed profiles in local mode; queries `profiles` in Supabase mode).
   - Show debounced monospace status (`AVAILABLE` / `TAKEN` / `RESERVED`) in Onboarding and Profile Editor.
3. **Optional Privacy-First Telemetry Hook (`lib/telemetry.ts`):**
   - Clean, zero-PII `track(event, props)` and `captureError(err, context)` module that is a silent no-op by default and plugs cleanly into optional PostHog / Sentry / custom endpoint env vars if configured later (documented in `.env.example` and `DEPLOYMENT.md`).
4. **WCAG AA Focus & Motion Audit:**
   - Verify visible `1px`/`2px` `#0038FF` `:focus-visible` rings on every interactive control, skip-to-content link in root layout, proper `aria-label`s, and `prefers-reduced-motion` compliance.

---

## PHASE 6 — CI/CD PIPELINE, PLAYWRIGHT E2E SUITE & PRE-DEPLOY FLIGHT CHECK

1. **GitHub Actions CI (`.github/workflows/ci.yml`):**
   - Triggers on `push` and `pull_request`: installs deps (`npm ci`), runs `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
2. **Automated Playwright E2E Suite (`playwright.config.ts`, `e2e/smoke.spec.ts`):**
   - Add `npm run test:e2e` script (note: keep Playwright as an optional/dev setup that doesn't bloat production bundle; use already-available Playwright if installed or clean config ready for CI/local).
   - Cover critical user journeys: Landing → Legal pages → Onboarding (18+ check + Demo Letterboxd Import) → Discover (Swipe, Undo, Block/Report) → Archive (Film & Auteur Dossier) → Matches & Screening Invite → Profile Edit & Privacy Toggle → `/u/defne` → `/api/health` & `/api/cinema/search` rate-limit headers.
3. **Pre-Deploy Flight Check Script (`scripts/check-prod.mjs`, `npm run check:prod`):**
   - Verifies: no hardcoded secrets in tracked files, `.env.example` documents all env vars used in `lib/env.ts`, `supabase/schema.sql` exists and contains all required tables/policies, `app/api/health` exists, and security headers are configured in `next.config.ts`.
4. **Supabase Staging Seed (`supabase/seed.sql`):**
   - Clean, documented optional SQL helper / instructions for seeding test data in a staging Supabase project.

---

## PHASE 7 — FULL SECURITY AUDIT, ALL VERIFICATION GATES & `PRODUCTION_REPORT.md`

Run and pass **EVERY** gate with **ZERO** failures or warnings:
1. `npm run check:prod` → PASS
2. `npm run typecheck` → 0 errors
3. `npm run lint` → 0 errors, 0 warnings
4. `npm test` → **160+ tests passing** (including new tests for `lib/validation.ts`, `lib/rate-limit.ts`, `lib/env.ts`, blocking/reporting, privacy toggles, username availability, and `/api/health`)
5. `npm run verify:images` → **684/684 URLs `200 OK`, 0 failures**
6. `npm run build` → clean production build
7. **Live `next start` Production Verification (Playwright):**
   - Verify HTTP Security Headers + CSP (`0` CSP violations in console!), `GET /api/health` `200 OK`, and `/api/cinema/search` rate-limit `X-RateLimit-*` + `429` behavior.
   - Walk **all routes** (`/`, `/onboarding`, `/discover`, `/archive`, `/matches`, `/profile`, `/u/defne`, `/auth`, `/legal/privacy`, `/legal/terms`, `/legal/guidelines`, `/robots.txt`, `/sitemap.xml`) on Desktop (`1440×900`) and Mobile (`375×667`, `390×844`) in `EN` and `TR`: **0 console errors, 0 CSP errors, 0 broken images, 0 horizontal overflow, 0 `<44px` touch targets, 0 banned visual tokens.**
8. Update `DEPLOYMENT.md`, `.env.example`, `README.md`, and write a clear Turkish **`PRODUCTION_REPORT.md`** summarizing everything hardened and the exact 3-minute launch checklist.
9. Final `git status` check (clean tree, no temp files, no secrets), commit, and **`git push origin claude/tender-heisenberg-s4ak6x`**.
