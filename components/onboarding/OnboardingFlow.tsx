"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { SAMPLE_PROFILE_DRAFT } from "@/data/profiles";
import { GENRES } from "@/data/taxonomy";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import type { Film, GenreId, Mode, Profile } from "@/lib/types";
import { cn, filmKey, lt, newId, uniqueBy } from "@/lib/utils";
import { ProfileCard } from "../discover/ProfileCard";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { IconArrowLeft, IconArrowRight, IconPlus, IconSpark, IconTicket, IconX } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { Sheet } from "../ui/Sheet";
import { StarInput } from "../ui/StarInput";
import { Button, Chip, Logo } from "../ui/primitives";
import { DirectorPicker } from "./DirectorPicker";
import { FilmPicker } from "./FilmPicker";

const STEPS = ["identity", "mode", "favorites", "taste", "takes"] as const;
type Step = (typeof STEPS)[number];

interface Draft {
  displayName: string;
  username: string;
  age: string;
  city: string;
  letterboxd: string;
  bio: string;
  mode: Mode;
  favorites: (Film | null)[];
  directors: string[];
  genres: GenreId[];
  hotTake: string;
  lastWatched: Film | null;
  rating: number;
  doubleFeature: Film | null;
  doubleFeatureNote: string;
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
    mode: p?.mode ?? "both",
    favorites: [0, 1, 2, 3].map((i) => p?.favorites[i] ?? null),
    directors: p?.directors ?? [],
    genres: p?.genres ?? [],
    hotTake: lt(p?.hotTake, locale),
    lastWatched: p?.lastWatched?.film ?? null,
    rating: p?.lastWatched?.rating ?? 4,
    doubleFeature: p?.doubleFeature?.film ?? null,
    doubleFeatureNote: lt(p?.doubleFeature?.note, locale),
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
  const favorites = d.favorites.filter((f): f is Film => Boolean(f));
  return {
    id: existing?.id ?? newId(),
    displayName: d.displayName.trim(),
    username: d.username,
    age: Number(d.age),
    city: d.city.trim(),
    letterboxd: d.letterboxd.trim().replace(/^@/, "") || undefined,
    bio: d.bio.trim(),
    mode: d.mode,
    favorites,
    directors: d.directors,
    genres: d.genres,
    hotTake: d.hotTake.trim() || undefined,
    lastWatched: d.lastWatched ? { film: d.lastWatched, rating: d.rating } : undefined,
    doubleFeature: d.doubleFeature ? { film: d.doubleFeature, note: d.doubleFeatureNote.trim() || undefined } : undefined,
    accent: favorites[0]?.palette.accent ?? "#FF8000",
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
      mode: s.mode,
      favorites: [...s.favorites],
      directors: [...s.directors],
      genres: [...s.genres],
      hotTake: s.hotTake,
      lastWatched: s.lastWatched.film,
      rating: s.lastWatched.rating,
      doubleFeature: s.doubleFeature.film,
      doubleFeatureNote: s.doubleFeature.note,
    });
    setShowErrors(false);
    setDirection(1);
    setStepIndex(STEPS.length - 1);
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
    draft.favorites.filter((f): f is Film => Boolean(f)).map((f) => f.director).filter(Boolean),
    (d) => d,
  );

  const titles = t.onboarding.steps[step];

  return (
    <div className="relative z-10 min-h-dvh">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:h-20 sm:px-8">
        <Link href="/">
          <Logo />
        </Link>
        <LanguageToggle />
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
        <div className="min-w-0">
          {/* Progress — five reels */}
          <div className="flex items-center justify-between">
            <p className="eyebrow">{editing ? t.onboarding.editTitle : t.onboarding.stepOf(stepIndex + 1, STEPS.length)}</p>
            {!editing && stepIndex === 0 && (
              <button type="button" onClick={useSample} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue hover:underline">
                <IconSpark size={15} /> {t.onboarding.useSample}
              </button>
            )}
          </div>
          <div className="mt-3 flex gap-1.5" aria-hidden>
            {STEPS.map((s, i) => (
              <button
                key={s}
                type="button"
                tabIndex={-1}
                onClick={() => i < stepIndex && go(i - stepIndex)}
                className={cn("h-1 flex-1 rounded-full transition-colors duration-500", i <= stepIndex ? "bg-orange" : "bg-white/10")}
              />
            ))}
          </div>

          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              initial={{ opacity: 0, x: 40 * direction }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 * direction }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="pt-8"
            >
              <h1 className="font-serif text-[2.6rem] leading-[1] sm:text-[3.4rem]">{titles.title}</h1>
              <p className="mt-3 max-w-lg text-[15px] text-mist">{titles.subtitle}</p>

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
                  <div className="flex flex-col gap-9">
                    <Field label={t.onboarding.fields.directors} hint={t.onboarding.fields.directorsHint} error={showErrors ? errors.directors : undefined}>
                      <DirectorPicker value={draft.directors} onChange={(v) => set("directors", v)} hints={directorHints} />
                    </Field>
                    <Field label={t.onboarding.fields.genres} error={showErrors ? errors.genres : undefined}>
                      <div className="flex flex-wrap gap-2">
                        {GENRES.map((g) => (
                          <Chip key={g.id} active={draft.genres.includes(g.id)} onClick={() => set("genres", draft.genres.includes(g.id) ? draft.genres.filter((x) => x !== g.id) : [...draft.genres, g.id])}>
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
            <div className="mt-12 lg:hidden">
              <p className="eyebrow mb-3">{t.onboarding.previewTitle}</p>
              <div className="h-[600px]">
                <ProfileCard profile={preview} />
              </div>
            </div>
          )}

          <div className="sticky bottom-0 z-10 -mx-5 mt-12 flex items-center justify-between gap-3 border-t border-line bg-ink/90 px-5 py-4 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
            <Button variant="ghost" onClick={() => (stepIndex === 0 ? router.push(editing ? "/profile" : "/") : go(-1))}>
              <IconArrowLeft size={16} /> {t.common.back}
            </Button>
            {step === "takes" ? (
              <Button variant="accent" size="lg" onClick={finish} disabled={saving}>
                {editing ? t.onboarding.saveChanges : t.onboarding.finish} <IconArrowRight size={17} />
              </Button>
            ) : (
              <Button size="lg" onClick={() => go(1)}>
                {t.common.next} <IconArrowRight size={17} />
              </Button>
            )}
          </div>
        </div>

        {/* Live preview (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-8">
            <p className="eyebrow mb-3">{t.onboarding.previewTitle}</p>
            <div className="h-[min(720px,calc(100dvh-8rem))]">
              <ProfileCard profile={preview} />
            </div>
          </div>
        </aside>
      </div>

      <Disclaimer className="mx-auto max-w-6xl px-5 pb-10 sm:px-8" withTmdb />

      <Sheet
        open={picker !== null}
        onClose={() => setPicker(null)}
        wide
        title={picker?.kind === "lastWatched" ? t.onboarding.fields.lastWatched : picker?.kind === "doubleFeature" ? t.onboarding.fields.doubleFeature : t.onboarding.steps.favorites.title}
        subtitle={picker?.kind === "favorite" ? t.onboarding.errors.favorites(draft.favorites.filter(Boolean).length) : undefined}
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

function previewProfile(d: Draft, existing: Profile | null): Profile {
  const p = toProfile(d, existing);
  return {
    ...p,
    displayName: p.displayName || "—",
    username: p.username || "you",
    age: p.age || 18,
    city: p.city || "…",
    favorites: [0, 1, 2, 3].map(
      (i) =>
        d.favorites[i] ?? {
          id: `empty-${i}`,
          title: "?",
          year: 0,
          director: "",
          genres: [],
          palette: { bg: "#1B2228", fg: "#4a5866", accent: "#222b33" },
          motif: "frame" as const,
        },
    ),
  };
}

// -- Steps ---------------------------------------------------------------------

function Field({ label, hint, error, children, optional }: { label: string; hint?: string; error?: string; children: ReactNode; optional?: boolean }) {
  const { t } = useI18n();
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-semibold text-paper">
          {label}
          {optional && <span className="ml-1.5 font-normal text-dim">· {t.common.optional}</span>}
        </span>
        {hint && <span className="text-right text-[12px] text-dim">{hint}</span>}
      </div>
      {children}
      {error && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-[12.5px] text-orange" role="alert">
          {error}
        </motion.p>
      )}
    </div>
  );
}

function IdentityStep({ draft, set, errors }: { draft: Draft; set: <K extends keyof Draft>(k: K, v: Draft[K]) => void; errors: Partial<Record<string, string>> }) {
  const { t } = useI18n();
  const F = t.onboarding.fields;
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Field label={F.displayName} error={errors.displayName}>
        <input className="field" value={draft.displayName} onChange={(e) => set("displayName", e.target.value)} placeholder={F.displayNamePh} autoComplete="given-name" maxLength={60} />
      </Field>
      <Field label={F.username} error={errors.username}>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-dim">@</span>
          <input
            className="field pl-8"
            value={draft.username}
            onChange={(e) => set("username", e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 20))}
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
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[12px] text-dim">letterboxd.com/</span>
          <input
            className="field pl-[7.4rem]"
            value={draft.letterboxd}
            onChange={(e) => set("letterboxd", e.target.value.replace(/[^A-Za-z0-9_]/g, "").slice(0, 40))}
            placeholder="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
      </Field>
      <div className="sm:col-span-2">
        <Field label={F.bio} hint={`${draft.bio.length}/240`} optional>
          <textarea className="field min-h-24 resize-none" value={draft.bio} onChange={(e) => set("bio", e.target.value.slice(0, 240))} placeholder={F.bioPh} rows={3} />
        </Field>
      </div>
    </div>
  );
}

function ModeStep({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  const { t } = useI18n();
  const options: { id: Mode; color: string; glyph: string }[] = [
    { id: "date", color: "#FF8000", glyph: "♥" },
    { id: "buddy", color: "#40BCF4", glyph: "🎞" },
    { id: "both", color: "#00E054", glyph: "✦" },
  ];
  return (
    <div role="radiogroup" className="grid gap-3 sm:grid-cols-3">
      {options.map((o) => {
        const active = value === o.id;
        return (
          <motion.button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            whileTap={{ scale: 0.98 }}
            className={cn("relative flex flex-col items-start gap-4 overflow-hidden rounded-2xl border p-5 text-left transition-colors duration-300", active ? "bg-card" : "border-line hover:border-line-strong")}
            style={active ? { borderColor: `${o.color}88` } : undefined}
          >
            {active && <motion.span layoutId="mode-glow" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(80% 80% at 0% 0%, ${o.color}22, transparent 70%)` }} />}
            <span className="relative grid h-11 w-11 place-items-center rounded-full text-lg" style={{ background: `${o.color}1f`, color: o.color }}>
              {o.glyph}
            </span>
            <span className="relative">
              <span className="block font-serif text-[1.7rem] leading-none">{t.modes[o.id]}</span>
              <span className="mt-2 block text-[13px] leading-snug text-mist">{t.modeDescriptions[o.id]}</span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

function FavoritesStep({ favorites, onOpen, onRemove, error }: { favorites: (Film | null)[]; onOpen: (slot: number) => void; onRemove: (slot: number) => void; error?: string }) {
  const { t } = useI18n();
  return (
    <div>
      <div className="grid grid-cols-4 gap-3 sm:gap-4">
        {favorites.map((f, i) => (
          <div key={i} className="flex flex-col gap-2">
            {f ? (
              <motion.div layout initial={{ opacity: 0, scale: 0.9, rotate: -2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} className="group relative">
                <button type="button" onClick={() => onOpen(i)} className="block w-full" aria-label={`${t.onboarding.fields.change}: ${f.title}`}>
                  <Poster film={f} rounded="rounded-lg" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(i)}
                  aria-label={`${t.onboarding.remove} ${f.title}`}
                  className="absolute -top-2 -right-2 grid h-7 w-7 place-items-center rounded-full border border-line-strong bg-ink text-mist shadow-lg transition-colors hover:text-paper"
                >
                  <IconX size={13} />
                </button>
              </motion.div>
            ) : (
              <button
                type="button"
                onClick={() => onOpen(i)}
                className="grid aspect-[2/3] w-full place-items-center rounded-lg border border-dashed border-line-strong text-dim transition-colors hover:border-orange/60 hover:text-orange"
              >
                <span className="flex flex-col items-center gap-1.5">
                  <IconPlus size={22} />
                  <span className="text-[11px] font-medium tabular-nums">{t.onboarding.slot(i + 1)}</span>
                </span>
              </button>
            )}
            <span className="line-clamp-1 text-center text-[11.5px] text-mist">{f ? `${f.title}` : " "}</span>
          </div>
        ))}
      </div>
      {error && (
        <p className="mt-4 text-[12.5px] text-orange" role="alert">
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
    <div className="flex flex-col gap-9">
      <Field label={F.hotTake} hint={`${draft.hotTake.length}/200`} optional>
        <textarea
          className="field min-h-24 resize-none font-serif text-[1.25rem] leading-snug"
          value={draft.hotTake}
          onChange={(e) => set("hotTake", e.target.value.slice(0, 200))}
          placeholder={F.hotTakePh}
          rows={3}
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label={F.lastWatched} optional>
          <FilmSlot film={draft.lastWatched} onOpen={() => openPicker({ kind: "lastWatched" })} onClear={() => set("lastWatched", null)}>
            {draft.lastWatched && (
              <div className="mt-2">
                <span className="mb-1 block text-[11px] text-dim">{F.rating}</span>
                <StarInput value={draft.rating} onChange={(v) => set("rating", v)} label={F.rating} />
              </div>
            )}
          </FilmSlot>
        </Field>
        <Field label={F.doubleFeature} hint={F.doubleFeatureHint} optional>
          <FilmSlot film={draft.doubleFeature} accent onOpen={() => openPicker({ kind: "doubleFeature" })} onClear={() => set("doubleFeature", null)}>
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

function FilmSlot({ film, onOpen, onClear, children, accent }: { film: Film | null; onOpen: () => void; onClear: () => void; children?: ReactNode; accent?: boolean }) {
  const { t } = useI18n();
  if (!film)
    return (
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "flex h-24 w-full items-center gap-3 rounded-2xl border border-dashed px-4 text-[14px] transition-colors",
          accent ? "border-blue/40 text-blue hover:bg-blue/5" : "border-line-strong text-mist hover:text-paper",
        )}
      >
        {accent ? <IconTicket size={20} /> : <IconPlus size={20} />} {t.onboarding.fields.chooseFilm}
      </button>
    );
  return (
    <div className={cn("flex gap-3.5 rounded-2xl border p-3", accent ? "border-blue/30 bg-blue/[0.04]" : "border-line")}>
      <button type="button" onClick={onOpen} className="w-16 shrink-0" aria-label={t.onboarding.fields.change}>
        <Poster film={film} rounded="rounded" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold">{film.title}</div>
            <div className="truncate text-[12px] text-mist tabular-nums">
              {film.year}
              {film.director && ` · ${film.director}`}
            </div>
          </div>
          <button type="button" onClick={onClear} aria-label={t.onboarding.remove} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-dim hover:text-paper">
            <IconX size={14} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
