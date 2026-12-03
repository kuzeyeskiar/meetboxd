"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { SAMPLE_PROFILE_DRAFT } from "@/data/profiles";
import { GENRES } from "@/data/taxonomy";
import { useI18n } from "@/lib/i18n";
import { preparePortrait } from "@/lib/photo";
import { useStore } from "@/lib/store";
import type { LetterboxdImport } from "@/lib/letterboxd/importer";
import type { EraId, Film, GenreId, Mode, Profile, VibeId } from "@/lib/types";
import { cn, filmKey, lt, newId, uniqueBy } from "@/lib/utils";
import { ProfileCard } from "../discover/ProfileCard";
import { LetterboxdImportPanel } from "../letterboxd/LetterboxdImport";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { Sheet } from "../ui/Sheet";
import { StarInput } from "../ui/StarInput";
import { Button, Chip, FilmCaption, FilmRating, FilmTitle, Logo, Mono } from "../ui/primitives";
import { DirectorPicker } from "./DirectorPicker";
import { FilmPicker } from "./FilmPicker";

const STEPS = ["identity", "mode", "favorites", "taste", "takes"] as const;
type Step = (typeof STEPS)[number];
const EASE = [0.23, 1, 0.32, 1] as const;

interface Draft {
  displayName: string;
  username: string;
  age: string;
  city: string;
  letterboxd: string;
  bio: string;
  photo: string;
  mode: Mode;
  favorites: (Film | null)[];
  directors: string[];
  genres: GenreId[];
  hotTake: string;
  lastWatched: Film | null;
  rating: number;
  doubleFeature: Film | null;
  doubleFeatureNote: string;
  /** Carried through untouched by the steps (filled by a Letterboxd import or an earlier save). */
  topFive: Film[];
  watchlist: Film[];
  eras: EraId[];
  vibes: VibeId[];
}

const USERNAME = /^[a-z0-9._]{3,20}$/;

function fromProfile(p: Profile | null, locale: "en" | "tr"): Draft {
  return {
    displayName: p?.displayName ?? "",
    username: p?.username ?? "",
    age: p ? String(p.age) : "",
    city: p?.city ?? "",
    letterboxd: p?.letterboxd ?? "",
    bio: lt(p?.bio, locale),
    photo: p?.photo ?? "",
    mode: p?.mode ?? "both",
    favorites: [0, 1, 2, 3].map((i) => p?.favorites[i] ?? null),
    directors: p?.directors ?? [],
    genres: p?.genres ?? [],
    hotTake: lt(p?.hotTake, locale),
    lastWatched: p?.lastWatched?.film ?? null,
    rating: p?.lastWatched?.rating ?? 4,
    doubleFeature: p?.doubleFeature?.film ?? null,
    doubleFeatureNote: lt(p?.doubleFeature?.note, locale),
    topFive: p?.topFive ?? [],
    watchlist: p?.watchlist ?? [],
    eras: p?.eras ?? [],
    vibes: p?.vibes ?? [],
  };
}

/** Fill the draft from a Letterboxd import: taste from the export, identity only where the draft is still empty. */
function applyImportToDraft(d: Draft, imp: LetterboxdImport): Draft {
  const favs = uniqueBy([...imp.favorites, ...d.favorites.filter((f): f is Film => Boolean(f))], filmKey).slice(0, 4);
  return {
    ...d,
    displayName: d.displayName || imp.identity.displayName || "",
    username: d.username || imp.identity.username || "",
    city: d.city || imp.identity.city || "",
    letterboxd: imp.identity.letterboxd ?? d.letterboxd,
    bio: d.bio || imp.identity.bio || "",
    favorites: [0, 1, 2, 3].map((i) => favs[i] ?? null),
    directors: imp.directors.length ? imp.directors : d.directors,
    genres: imp.genres.length ? imp.genres : d.genres,
    lastWatched: imp.lastWatched?.film ?? d.lastWatched,
    rating: imp.lastWatched?.rating ?? d.rating,
    topFive: imp.topFive.length ? imp.topFive : d.topFive,
    watchlist: imp.watchlist.length ? imp.watchlist : d.watchlist,
    eras: imp.eras.length ? imp.eras : d.eras,
  };
}

function validate(step: Step, d: Draft, t: ReturnType<typeof useI18n>["t"]): Partial<Record<string, string>> {
  const e: Record<string, string> = {};
  if (step === "identity") {
    if (!d.displayName.trim()) e.displayName = t.onboarding.errors.displayName;
    if (!USERNAME.test(d.username)) e.username = t.onboarding.errors.username;
    const age = Number(d.age);
    if (!Number.isInteger(age) || age < 18 || age > 120) e.age = t.onboarding.errors.age;
    if (!d.city.trim()) e.city = t.onboarding.errors.city;
  }
  if (step === "favorites") {
    const n = d.favorites.filter(Boolean).length;
    if (n < 4) e.favorites = t.onboarding.errors.favorites(n);
  }
  if (step === "taste") {
    if (!d.directors.length) e.directors = t.onboarding.errors.directors;
    if (!d.genres.length) e.genres = t.onboarding.errors.genres;
  }
  return e;
}

function toProfile(d: Draft, existing: Profile | null): Profile {
  return {
    id: existing?.id ?? newId(),
    displayName: d.displayName.trim(),
    username: d.username,
    age: Number(d.age),
    city: d.city.trim(),
    letterboxd: d.letterboxd.trim().replace(/^@/, "") || undefined,
    bio: d.bio.trim(),
    mode: d.mode,
    photo: d.photo || undefined,
    favorites: d.favorites.filter((f): f is Film => Boolean(f)),
    directors: d.directors,
    genres: d.genres,
    hotTake: d.hotTake.trim() || undefined,
    lastWatched: d.lastWatched ? { film: d.lastWatched, rating: d.rating } : undefined,
    doubleFeature: d.doubleFeature ? { film: d.doubleFeature, note: d.doubleFeatureNote.trim() || undefined } : undefined,
    topFive: d.topFive.length ? d.topFive : undefined,
    watchlist: d.watchlist.length ? d.watchlist : undefined,
    eras: d.eras.length ? d.eras : undefined,
    vibes: d.vibes.length ? d.vibes : undefined,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
}

type PickerTarget = { kind: "favorite"; slot: number } | { kind: "lastWatched" } | { kind: "doubleFeature" } | null;

export function OnboardingFlow() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { profile, saveProfile } = useStore();
  const editing = Boolean(profile);
  const [draft, setDraft] = useState<Draft>(() => fromProfile(profile, locale));
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [showErrors, setShowErrors] = useState(false);
  const [picker, setPicker] = useState<PickerTarget>(null);
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [imported, setImported] = useState(false);

  const step = STEPS[stepIndex]!;
  const errors = validate(step, draft, t);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const preview = useMemo(() => previewProfile(draft, profile), [draft, profile]);

  const go = (delta: number) => {
    if (delta > 0 && Object.keys(errors).length) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setDirection(delta);
    setStepIndex((i) => Math.min(STEPS.length - 1, Math.max(0, i + delta)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const finish = async () => {
    for (const s of STEPS) {
      if (Object.keys(validate(s, draft, t)).length) {
        setDirection(-1);
        setStepIndex(STEPS.indexOf(s));
        setShowErrors(true);
        return;
      }
    }
    setSaving(true);
    await saveProfile(toProfile(draft, profile));
    router.push(editing ? "/profile" : "/discover");
  };

  const useSample = () => {
    const s = SAMPLE_PROFILE_DRAFT;
    setDraft({
      displayName: s.displayName,
      username: s.username,
      age: String(s.age),
      city: s.city,
      letterboxd: s.letterboxd,
      bio: s.bio,
      photo: s.photo,
      mode: s.mode,
      favorites: [...s.favorites],
      directors: [...s.directors],
      genres: [...s.genres],
      hotTake: s.hotTake,
      lastWatched: s.lastWatched.film,
      rating: s.lastWatched.rating,
      doubleFeature: s.doubleFeature.film,
      doubleFeatureNote: s.doubleFeature.note,
      topFive: [],
      watchlist: [...s.watchlist],
      eras: [],
      vibes: [],
    });
    setShowErrors(false);
    setDirection(1);
    setStepIndex(STEPS.length - 1);
  };

  const onImport = (imp: LetterboxdImport) => {
    setDraft((d) => applyImportToDraft(d, imp));
    setImportOpen(false);
    setImported(true);
    setShowErrors(true);
    setDirection(-1);
    setStepIndex(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onPick = (film: Film) => {
    if (!picker) return;
    if (picker.kind === "favorite") {
      const favs = [...draft.favorites];
      const existing = favs.findIndex((f) => f && filmKey(f) === filmKey(film));
      if (existing >= 0) {
        favs[existing] = null; // tapping a chosen film removes it
      } else {
        const target = !favs[picker.slot] ? picker.slot : favs.findIndex((f) => !f);
        favs[target >= 0 ? target : picker.slot] = film;
      }
      set("favorites", favs);
      const nextEmpty = favs.findIndex((f) => !f);
      if (nextEmpty < 0) setPicker(null);
      else setPicker({ kind: "favorite", slot: nextEmpty });
    } else if (picker.kind === "lastWatched") {
      set("lastWatched", film);
      setPicker(null);
    } else {
      set("doubleFeature", film);
      setPicker(null);
    }
  };

  const directorHints = uniqueBy(
    draft.favorites
      .filter((f): f is Film => Boolean(f))
      .map((f) => f.director)
      .filter(Boolean),
    (d) => d,
  );

  const titles = t.onboarding.steps[step];
  const n = String(stepIndex + 1).padStart(2, "0");

  return (
    <div className="relative min-h-dvh">
      {/* Masthead */}
      <header className="grid h-16 grid-cols-[auto_1fr_auto] items-center border-b border-line px-4 sm:h-[72px] sm:px-5">
        <Link href="/" className="press hit">
          <Logo className="text-[1.9rem] sm:text-[2.3rem]" />
        </Link>
        <p className="mono w-full min-w-0 truncate px-3 text-center">{editing ? t.onboarding.editTitle : t.onboarding.stepOf(stepIndex + 1, STEPS.length)}</p>
        <LanguageToggle />
      </header>

      {/* Reels */}
      <nav className="grid grid-cols-5 border-b border-line" aria-label={t.onboarding.progress}>
        {STEPS.map((s, i) => (
          <button
            key={s}
            type="button"
            disabled={i >= stepIndex}
            onClick={() => go(i - stepIndex)}
            aria-current={i === stepIndex ? "step" : undefined}
            className={cn(
              "cell-btn relative flex h-11 items-center justify-center border-l border-line px-2 font-mono text-[10px] tracking-[0.06em] uppercase first:border-l-0 sm:justify-start sm:px-4 sm:text-[11px]",
              i <= stepIndex ? "text-paper" : "text-dim",
              i < stepIndex && "hover:bg-card",
            )}
          >
            <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            <span className="ml-2 hidden truncate sm:inline">{t.onboarding.steps[s].short}</span>
            {i <= stepIndex && <span className="absolute inset-x-0 bottom-0 h-1 bg-cobalt" aria-hidden />}
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="min-w-0 lg:border-r lg:border-line">
          <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-5">
            <Mono>
              {n} / {titles.short}
            </Mono>
          </div>

          <AnimatePresence mode="popLayout" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              initial={{ opacity: 0, x: 20 * direction }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 * direction, transition: { duration: 0.14 } }}
              transition={{ duration: 0.24, ease: EASE }}
              className="px-4 pt-6 pb-10 sm:px-5 sm:pt-8"
            >
              <h1 className="display text-[3.4rem] text-paper sm:text-[5rem]">{titles.title}</h1>
              <p className="mt-3 max-w-lg text-[15.5px] leading-relaxed text-mist">{titles.subtitle}</p>

              {step === "identity" && (
                <div className={cn("mt-7 grid grid-cols-1 border border-line", !editing && "sm:grid-cols-2")}>
                  <button
                    type="button"
                    onClick={() => setImportOpen(true)}
                    className="cell-btn flex min-h-16 items-center justify-between gap-3 bg-cobalt px-4 text-left text-white hover:bg-cobalt-hover"
                  >
                    <span className="font-mono text-[12px] tracking-[0.06em] uppercase sm:text-[13px]">[ {t.letterboxd.cta} ]</span>
                    <span aria-hidden className="display text-[1.6rem]">→</span>
                  </button>
                  {!editing && (
                    <button
                      type="button"
                      onClick={useSample}
                      className="cell-btn flex min-h-16 items-center justify-between gap-3 border-t border-line px-4 text-left text-paper hover:bg-card sm:border-t-0 sm:border-l"
                    >
                      <span className="font-mono text-[12px] tracking-[0.06em] uppercase sm:text-[13px]">[ {t.onboarding.useSample} ]</span>
                      <span aria-hidden className="display text-[1.6rem]">→</span>
                    </button>
                  )}
                </div>
              )}
              {step === "identity" && imported && (
                <p role="status" className="mt-4 border-l-2 border-cobalt pl-3 font-mono text-[12px] leading-relaxed tracking-[0.02em] text-paper">
                  {t.letterboxd.applied}
                </p>
              )}

              <div className="mt-9">
                {step === "identity" && <IdentityStep draft={draft} set={set} errors={showErrors ? errors : {}} />}
                {step === "mode" && <ModeStep value={draft.mode} onChange={(m) => set("mode", m)} />}
                {step === "favorites" && (
                  <FavoritesStep
                    favorites={draft.favorites}
                    onOpen={(slot) => setPicker({ kind: "favorite", slot })}
                    onRemove={(slot) => set("favorites", draft.favorites.map((f, i) => (i === slot ? null : f)))}
                    error={showErrors ? errors.favorites : undefined}
                  />
                )}
                {step === "taste" && (
                  <div className="flex flex-col gap-10">
                    <Field label={t.onboarding.fields.directors} hint={t.onboarding.fields.directorsHint} error={showErrors ? errors.directors : undefined}>
                      <DirectorPicker value={draft.directors} onChange={(v) => set("directors", v)} hints={directorHints} />
                    </Field>
                    <Field label={t.onboarding.fields.genres} error={showErrors ? errors.genres : undefined}>
                      <div className="flex flex-wrap gap-2">
                        {GENRES.map((g) => (
                          <Chip
                            key={g.id}
                            active={draft.genres.includes(g.id)}
                            onClick={() => set("genres", draft.genres.includes(g.id) ? draft.genres.filter((x) => x !== g.id) : [...draft.genres, g.id])}
                          >
                            {g.label[locale]}
                          </Chip>
                        ))}
                      </div>
                    </Field>
                  </div>
                )}
                {step === "takes" && <TakesStep draft={draft} set={set} openPicker={setPicker} />}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Mobile preview on the last step */}
          {step === "takes" && (
            <div className="border-t border-line px-4 py-5 sm:px-5 lg:hidden">
              <Mono className="mb-3">{t.onboarding.previewTitle}</Mono>
              <div className="h-[640px]">
                <ProfileCard profile={preview} />
              </div>
            </div>
          )}

          {/* Back / next: two cells */}
          <div className="sticky bottom-0 z-10 grid grid-cols-[auto_1fr] border-t border-line bg-ink pb-[env(safe-area-inset-bottom)]">
            <button
              type="button"
              onClick={() => (stepIndex === 0 ? router.push(editing ? "/profile" : "/") : go(-1))}
              className="cell-btn flex h-16 items-center border-r border-line px-5 font-mono text-[12px] tracking-[0.06em] text-paper uppercase hover:bg-card"
            >
              <span>[ ← {t.common.back} ]</span>
            </button>
            {step === "takes" ? (
              <button type="button" onClick={finish} disabled={saving} className="cell-btn flex h-16 items-center justify-center bg-cobalt px-5 text-white hover:bg-cobalt-hover disabled:opacity-60">
                <span className="display text-[1.45rem] whitespace-nowrap sm:text-[1.9rem]">
                  {editing ? t.onboarding.saveChanges : t.onboarding.finish} <span aria-hidden>→</span>
                </span>
              </button>
            ) : (
              <button type="button" onClick={() => go(1)} className="cell-btn flex h-16 items-center justify-center bg-paper px-5 text-ink hover:bg-white">
                <span className="display text-[1.45rem] whitespace-nowrap sm:text-[1.9rem]">
                  {t.common.next} <span aria-hidden>→</span>
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Live preview (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-0 p-5">
            <Mono className="mb-3">{t.onboarding.previewTitle}</Mono>
            <div className="h-[min(700px,calc(100dvh-7rem))]">
              <ProfileCard profile={preview} />
            </div>
          </div>
        </aside>
      </div>

      <Disclaimer className="border-t border-line px-4 py-6 sm:px-5" withSources />

      <Sheet open={importOpen} onClose={() => setImportOpen(false)} wide title={t.letterboxd.title} subtitle={t.letterboxd.subtitle}>
        {importOpen && <LetterboxdImportPanel onApply={onImport} />}
      </Sheet>

      <Sheet
        open={picker !== null}
        onClose={() => setPicker(null)}
        wide
        title={picker?.kind === "lastWatched" ? t.onboarding.fields.lastWatched : picker?.kind === "doubleFeature" ? t.onboarding.fields.doubleFeature : t.onboarding.steps.favorites.title}
        subtitle={picker?.kind === "favorite" ? favoritesHint(draft.favorites.filter(Boolean).length, t) : undefined}
      >
        <FilmPicker
          onSelect={onPick}
          selected={
            picker?.kind === "favorite"
              ? draft.favorites.filter((f): f is Film => Boolean(f))
              : picker?.kind === "lastWatched"
                ? draft.lastWatched
                  ? [draft.lastWatched]
                  : []
                : draft.doubleFeature
                  ? [draft.doubleFeature]
                  : []
          }
        />
      </Sheet>
    </div>
  );
}

const favoritesHint = (n: number, t: ReturnType<typeof useI18n>["t"]) => (n >= 4 ? t.onboarding.favoritesFull : t.onboarding.errors.favorites(n));

/** The live preview card: placeholders render as quiet slates, never fake art. */
function previewProfile(d: Draft, existing: Profile | null): Profile {
  const p = toProfile(d, existing);
  return {
    ...p,
    displayName: p.displayName || "—",
    username: p.username || "you",
    age: p.age || 18,
    city: p.city || "—",
    favorites: [0, 1, 2, 3].map((i) => d.favorites[i] ?? { id: `empty-${i}`, title: "", year: 0, director: "", genres: [] }),
  };
}

// -- Steps ---------------------------------------------------------------------

function Field({
  label,
  hint,
  counter,
  error,
  children,
  optional,
}: {
  label: string;
  /** Helper text, under the label. */
  hint?: string;
  /** e.g. "12/200", right-aligned. */
  counter?: string;
  error?: string;
  children: ReactNode;
  optional?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div>
      <div className="mb-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-mono text-[12px] tracking-[0.06em] text-paper uppercase">
            {label}
            {optional && <span className="ml-2 text-mist">{"// "}{t.common.optional}</span>}
          </span>
          {counter && <span className="mono shrink-0 text-[11px]">{counter}</span>}
        </div>
        {hint && <p className="mt-1 text-[13px] leading-snug text-mist">{hint}</p>}
      </div>
      {children}
      {error && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16 }}
          className="mt-2 border-l-2 border-cobalt pl-2.5 font-mono text-[12px] tracking-[0.02em] text-paper"
          role="alert"
        >
          {error}
        </motion.p>
      )}
    </div>
  );
}

function PhotoField({ draft, set }: { draft: Draft; set: <K extends keyof Draft>(k: K, v: Draft[K]) => void }) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      set("photo", await preparePortrait(file));
    } catch {
      setError(t.onboarding.fields.photoError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-stretch gap-5">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void onFile(e.dataTransfer.files[0]);
        }}
        className={cn("press relative aspect-[4/5] w-28 shrink-0 overflow-hidden border sm:w-36", draft.photo ? "border-line" : "border-line-strong text-mist hover:border-cobalt hover:text-paper")}
        aria-label={draft.photo ? t.onboarding.fields.photoChange : t.onboarding.fields.photoAdd}
      >
        {draft.photo ? (
          <Portrait person={{ displayName: draft.displayName, photo: draft.photo, favorites: [] }} sizes="144px" />
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-2 font-mono text-[11px] tracking-[0.06em] uppercase">
            <span className="text-[2rem] leading-none font-extralight">+</span>
            {busy ? "…" : t.onboarding.fields.photoAdd}
          </span>
        )}
      </button>
      <div className="flex min-w-0 flex-col">
        <p className="font-mono text-[12px] tracking-[0.06em] text-paper uppercase">
          {t.onboarding.fields.photo} <span className="text-mist">{"// "}{t.common.optional}</span>
        </p>
        <p className="mt-1.5 max-w-xs text-[13.5px] leading-relaxed text-mist">{t.onboarding.fields.photoHint}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-3">
          <Button size="sm" variant="ghost" onClick={() => input.current?.click()} disabled={busy}>
            {draft.photo ? t.onboarding.fields.photoChange : t.onboarding.fields.photoAdd}
          </Button>
          {draft.photo && (
            <Button size="sm" variant="ghost" onClick={() => set("photo", "")}>
              {t.onboarding.remove}
            </Button>
          )}
        </div>
        {error && (
          <p className="mt-2 border-l-2 border-cobalt pl-2.5 font-mono text-[12px] text-paper" role="alert">
            {error}
          </p>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
    </div>
  );
}

function IdentityStep({ draft, set, errors }: { draft: Draft; set: <K extends keyof Draft>(k: K, v: Draft[K]) => void; errors: Partial<Record<string, string>> }) {
  const { t } = useI18n();
  const F = t.onboarding.fields;
  return (
    <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 [&>*]:min-w-0">
      <div className="sm:col-span-2">
        <PhotoField draft={draft} set={set} />
      </div>
      <Field label={F.displayName} error={errors.displayName}>
        <input className="field" value={draft.displayName} onChange={(e) => set("displayName", e.target.value)} placeholder={F.displayNamePh} autoComplete="given-name" maxLength={60} />
      </Field>
      <Field label={F.username} error={errors.username}>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-dim">@</span>
          <input
            className="field pl-8"
            value={draft.username}
            onChange={(e) =>
              set(
                "username",
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9._]/g, "")
                  .slice(0, 20),
              )
            }
            placeholder={F.usernamePh}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
      </Field>
      <Field label={F.age} error={errors.age}>
        <input className="field tabular-nums" inputMode="numeric" value={draft.age} onChange={(e) => set("age", e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="27" />
      </Field>
      <Field label={F.city} error={errors.city}>
        <input className="field" value={draft.city} onChange={(e) => set("city", e.target.value)} placeholder={F.cityPh} autoComplete="address-level2" maxLength={80} />
      </Field>
      <Field label={F.letterboxd} hint={F.letterboxdHint} optional>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-[12px] text-dim">letterboxd.com/</span>
          <input
            className="field pl-[8.2rem]"
            value={draft.letterboxd}
            onChange={(e) => set("letterboxd", e.target.value.replace(/[^A-Za-z0-9_]/g, "").slice(0, 40))}
            placeholder="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
      </Field>
      <div className="sm:col-span-2">
        <Field label={F.bio} counter={`${draft.bio.length}/240`} optional>
          <textarea className="field min-h-24 resize-none leading-relaxed" value={draft.bio} onChange={(e) => set("bio", e.target.value.slice(0, 240))} placeholder={F.bioPh} rows={3} />
        </Field>
      </div>
    </div>
  );
}

function ModeStep({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  const { t } = useI18n();
  const options: Mode[] = ["date", "buddy", "both"];
  return (
    <div role="radiogroup" className="grid grid-cols-1 border border-line sm:grid-cols-3">
      {options.map((id, i) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(id)}
            className={cn(
              "cell-btn flex min-h-44 flex-col justify-between p-5 text-left",
              i > 0 && "border-t border-line sm:border-t-0 sm:border-l",
              active ? "bg-cobalt text-white" : "text-paper hover:bg-card",
            )}
          >
            <span className={cn("font-mono text-[12px] tracking-[0.06em] uppercase", active ? "text-white" : "text-mist")}>
              {String(i + 1).padStart(2, "0")} / {active ? t.onboarding.selected : ""}
            </span>
            <span>
              <span className="display block text-[2.6rem]">{t.modes[id]}</span>
              <span className={cn("mt-2 block text-[14px] leading-snug", active ? "text-white/85" : "text-mist")}>{t.modeDescriptions[id]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function FavoritesStep({ favorites, onOpen, onRemove, error }: { favorites: (Film | null)[]; onOpen: (slot: number) => void; onRemove: (slot: number) => void; error?: string }) {
  const { t } = useI18n();
  return (
    <div>
      <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
        {favorites.map((f, i) => (
          <div key={i} className="flex min-w-0 flex-col gap-2">
            {f ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2, ease: EASE }} className="relative border border-line p-[3px]">
                <button type="button" onClick={() => onOpen(i)} className="press block w-full" aria-label={`${t.onboarding.fields.change}: ${f.title}`}>
                  <Poster film={f} sizes="(min-width: 640px) 160px, 22vw" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(i)}
                  aria-label={`${t.onboarding.remove} ${f.title}`}
                  className="press hit absolute top-1 right-1 grid h-7 w-7 place-items-center bg-ink font-mono text-[12px] text-paper hover:bg-cobalt"
                >
                  ×
                </button>
              </motion.div>
            ) : (
              <button
                type="button"
                onClick={() => onOpen(i)}
                className="press grid aspect-[2/3] w-full place-items-center border border-dashed border-line-strong text-mist hover:border-cobalt hover:text-paper"
              >
                <span className="flex flex-col items-center gap-2 font-mono text-[11px] tracking-[0.06em] uppercase">
                  <span className="text-[2rem] leading-none font-extralight">+</span>
                  {t.onboarding.slot(i + 1)}
                </span>
              </button>
            )}
            <span className="mono line-clamp-1 text-[10.5px]">{f ? <FilmCaption film={f} /> : " "}</span>
          </div>
        ))}
      </div>
      {error && (
        <p className="mt-4 border-l-2 border-cobalt pl-2.5 font-mono text-[12px] text-paper" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function TakesStep({ draft, set, openPicker }: { draft: Draft; set: <K extends keyof Draft>(k: K, v: Draft[K]) => void; openPicker: (p: PickerTarget) => void }) {
  const { t } = useI18n();
  const F = t.onboarding.fields;
  return (
    <div className="flex flex-col gap-10">
      <Field label={F.hotTake} counter={`${draft.hotTake.length}/200`} optional>
        <textarea
          className="field min-h-28 resize-none text-[1.3rem] leading-snug"
          value={draft.hotTake}
          onChange={(e) => set("hotTake", e.target.value.slice(0, 200))}
          placeholder={F.hotTakePh}
          rows={3}
        />
      </Field>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        <Field label={F.lastWatched} hint={F.lastWatchedHint} optional>
          <FilmSlot film={draft.lastWatched} onOpen={() => openPicker({ kind: "lastWatched" })} onClear={() => set("lastWatched", null)}>
            {draft.lastWatched && (
              <div className="mt-2">
                <span className="mono mb-0.5 block text-[11px]">{F.rating}</span>
                <StarInput value={draft.rating} onChange={(v) => set("rating", v)} label={F.rating} />
              </div>
            )}
          </FilmSlot>
        </Field>
        <Field label={F.doubleFeature} hint={F.doubleFeatureHint} optional>
          <FilmSlot film={draft.doubleFeature} onOpen={() => openPicker({ kind: "doubleFeature" })} onClear={() => set("doubleFeature", null)}>
            {draft.doubleFeature && (
              <input
                className="field mt-2 h-10 text-[13px]"
                value={draft.doubleFeatureNote}
                onChange={(e) => set("doubleFeatureNote", e.target.value.slice(0, 80))}
                placeholder={F.doubleFeatureNotePh}
                aria-label={F.doubleFeatureNote}
              />
            )}
          </FilmSlot>
        </Field>
      </div>
    </div>
  );
}

function FilmSlot({ film, onOpen, onClear, children }: { film: Film | null; onOpen: () => void; onClear: () => void; children?: ReactNode }) {
  const { t } = useI18n();
  if (!film)
    return (
      <button
        type="button"
        onClick={onOpen}
        className="press flex h-24 w-full items-center justify-center border border-dashed border-line-strong font-mono text-[12px] tracking-[0.06em] text-mist uppercase hover:border-cobalt hover:text-paper"
      >
        [ + {t.onboarding.fields.chooseFilm} ]
      </button>
    );
  return (
    <div className="flex gap-4 border border-line p-3">
      <button type="button" onClick={onOpen} className="press w-16 shrink-0" aria-label={t.onboarding.fields.change}>
        <Poster film={film} sizes="64px" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="display truncate text-[1.6rem] text-paper">
              <FilmTitle film={film} />
            </div>
            <div className="mono mt-1 flex items-baseline gap-2 truncate text-[11px]">
              <span className="truncate"><FilmCaption film={film} /></span>
              <FilmRating film={film} />
            </div>
          </div>
          <button type="button" onClick={onClear} aria-label={t.onboarding.remove} className="press hit -mt-1 grid h-8 w-8 shrink-0 place-items-center font-mono text-mist hover:text-paper">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
