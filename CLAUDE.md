# Meetboxd — Project Instructions for Claude (Cloud & Local)

Meetboxd is a cinephile social & dating web app (Letterboxd taste matching meets MUBI editorial cinema meets Hinge card craft).

## Mandatory Skills & Agents (Repo-Local)
This repository ships curated UI/UX, anti-AI-slop, and Emil Kowalski design-engineering skills inside `.claude/skills/` and specialized subagents inside `.claude/agents/` so **both Claude Cloud and Local Claude Code sessions** produce agency-grade craft.

Before making ANY UI, layout, typography, CSS, or animation change, **read the relevant `SKILL.md` files from `.claude/skills/`**:
- **Art Direction & Anti-AI-Slop:** `.claude/skills/genjutsu/SKILL.md`, `.claude/skills/soft-skill/SKILL.md`, `.claude/skills/taste-skill/SKILL.md`, `.claude/skills/frontend-design/SKILL.md`, `.claude/skills/redesign-skill/SKILL.md`, `.claude/skills/design-dna/SKILL.md`
- **Design Engineering & Motion (Emil Kowalski):** `.claude/skills/emil-design-eng/SKILL.md`, `.claude/skills/make-interfaces-feel-better/SKILL.md`, `.claude/skills/animate/SKILL.md`, `.claude/skills/choreograph/SKILL.md`, `.claude/skills/gestures/SKILL.md`, `.claude/skills/mobile-native/SKILL.md`, `.claude/skills/review-animations/SKILL.md`, `.claude/skills/improve-animations/SKILL.md`, `.claude/skills/animation-performance/SKILL.md`, `.claude/skills/break-ui/SKILL.md`, `.claude/skills/fix-layout-shift/SKILL.md`

Use the repo-local subagents when appropriate:
- `design-director` (`.claude/agents/design-director.md`) for visual direction and redesign decisions.
- `visual-qa-critic` (`.claude/agents/visual-qa-critic.md`) to audit rendered UI, posters, responsiveness, and zero-AI-slop compliance before finishing.

## Non-Negotiable Visual & Product Standards
1. **Zero AI Slop:**
   - NEVER use circular percentage rings (`87%`, `91%` SVG donut rings) for taste compatibility. Use subtle, editorial typography (e.g., compact tabular match pill or cinema ticket stub metadata).
   - NEVER nest heavy bordered boxes inside bordered cards ("box-in-box" SaaS look). Use calm tonal contrast, hairline borders (`rgba(255,255,255,0.08)`), and generous whitespace.
   - NEVER use geometric placeholder SVGs as movie posters or letter-monogram circles (`DA`, `MK`) as primary profile photos.
2. **Real Cinema Data & Imagery:**
   - Movies, directors, release years, runtimes, and poster art must be real cinema titles with genuine `2:3` poster photography (via TMDB/IMDb/Wikidata/OMDb or curated verified high-res poster URLs with resilient fallback).
   - User profiles should feel like real cinephiles with editorial portrait photography, film taste prompts, Four Favorites poster strip, and shared-director / shared-film chemistry.
3. **Editorial Cinema Aesthetic (MUBI × Criterion × Hinge):**
   - Deep darkroom cinema canvas (warm charcoal/obsidian, never flat generic Tailwind slate/gray), tactile typography pairing (editorial serif display + crisp sans + tabular numerals), razor-sharp `2:3` movie posters with subtle hairline edges, and mobile-native touch ergonomics.
4. **Engineering & Next.js 16 Rules:**
   - Follow `AGENTS.md` for Next.js 16 breaking changes (`node_modules/next/dist/docs/`).
   - Ensure `npm run build`, typecheck, and `npm test` pass cleanly with zero Next.js dev overlay issues (`cacheComponents` / instant validation warnings must be resolved cleanly).
   - Never commit secrets or API keys; keep optional API keys in `.env.example`.
