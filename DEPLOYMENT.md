# Deploying Meetboxd (≈3 minutes)

Meetboxd runs in two modes:

| Mode | Env | What you get |
| ---- | --- | ------------ |
| **Local** (default) | none | Everything works out of the box: live IMDb search, the 160-film archive, 24 seed cinephiles, Letterboxd import, simulated chat replies. Data lives in the browser (`localStorage`); JSON backup/restore from `/profile`. |
| **Supabase** | 3 public vars | Real accounts (guest + email magic link / code), Postgres persistence, realtime messages / matches / accepted invites, portrait uploads to Storage. |

TMDB is optional in both: without `TMDB_API_KEY` live search uses IMDb's public suggestion index (posters, IMDb ids); with it, every live result also carries director, genres and runtime.

---

## 1. Vercel (1 minute)

1. Push the repository to GitHub and import it at **vercel.com/new** (framework: Next.js, no build settings to change).
2. Deploy. That's a working local-mode Meetboxd.

Optional environment variables (Project → Settings → Environment Variables):

```bash
TMDB_API_KEY=            # v3 key (32 hex) or v4 read token (eyJ…), server-only
NEXT_PUBLIC_DATA_BACKEND=supabase
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
```

Redeploy after changing them (`NEXT_PUBLIC_*` values are inlined at build time).

## 2. Supabase (2 minutes)

1. Create a project at **supabase.com** and copy *Project URL* and *anon public key* (Settings → API) into the variables above.
2. **SQL editor → New query →** paste `supabase/schema.sql` → **Run**. It is idempotent: run it again after every upgrade. It creates `profiles`, `swipes`, `matches`, `messages`, the mutual-like trigger, row-level security, realtime publication, and the public `portraits` bucket with per-user folders.
3. **Authentication → Sign In / Providers:**
   - enable **Anonymous sign-ins** (guest sessions: first visit works with no login);
   - enable **Email** (magic link + 6-digit code; keep "Confirm email" on).
4. **Authentication → URL Configuration:** set *Site URL* to your Vercel domain and add `https://<your-domain>/auth` to *Redirect URLs* (and `http://localhost:3000/auth` for local development).
5. Redeploy. Visit `/auth`: it shows your session (guest or email), sends magic links, verifies codes, links an email to a guest account without losing anything, and signs out.

### What the schema upgrade (v1.0) adds

- `profiles.watchlist jsonb` (≤ 8 films) for **BOTH WANT TO SEE**.
- `message_kind` gains `invite`; `messages.invite jsonb` holds a screening invite (`films[1..2]`, `format`, `venue`, `when`, `note`, `status`), and participants may update only that column (accept / un-accept).
- `swipes` delete policy (Undo) and `matches` delete policy (Unmatch).
- `portraits` storage bucket (public read, write only under `<uid>/`). Without it, portraits are stored as downscaled JPEG data URLs.

### Seeding candidates

In Supabase mode the deck shows real users. To demo with the 24 seed cinephiles, run the app in local mode, or insert rows into `profiles` for test users you create in Authentication → Users.

## 3. Local development

```bash
npm install
npm run dev            # http://localhost:3000
```

```bash
npm run typecheck && npm test && npm run lint && npm run build
```

```bash
npm run verify:images  # live 200-OK check of every poster, still and portrait
```

## Notes

- The OpenGraph card (`app/opengraph-image.tsx`), the home-screen icon (`app/apple-icon.tsx`) and the PWA manifest (`app/manifest.ts`) are generated at build time.
- `/api/cinema/search` caches upstream answers for an hour (`"use cache"` + `Cache-Control: s-maxage=3600`).
- Meetboxd is an independent community project and is not affiliated with Letterboxd.
