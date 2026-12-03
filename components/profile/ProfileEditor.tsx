"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState, type ReactNode } from "react";
import { GENRES, genreLabel } from "@/data/taxonomy";
import { useI18n } from "@/lib/i18n";
import { cityLabel, personLang } from "@/lib/locale-text";
import { preparePortrait } from "@/lib/photo";
import { useStore } from "@/lib/store";
import type { Film, Mode, Profile } from "@/lib/types";
import { cn, filmKey, lt } from "@/lib/utils";
import { FilmButton } from "../dossier/FilmButton";
import { DirectorPicker } from "../onboarding/DirectorPicker";
import { FilmPicker } from "../onboarding/FilmPicker";
import { Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { Sheet } from "../ui/Sheet";
import { StarInput } from "../ui/StarInput";
import { Chip, FilmTitle, Mono, modeText, Stars } from "../ui/primitives";

type SectionId = "identity" | "mode" | "favorites" | "topFive" | "watchlist" | "directors" | "genres" | "hotTake" | "lastWatched" | "doubleFeature";

const ORDER: SectionId[] = ["identity", "mode", "favorites", "topFive", "watchlist", "directors", "genres", "hotTake", "lastWatched", "doubleFeature"];
const USERNAME = /^[a-z0-9._]{3,20}$/;
const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * EDIT IN PLACE: every part of the profile as a numbered, 1px-ruled row.
 * `[ EDIT ]` opens that row's editor right there; `[ SAVE → ]` writes just that
 * part. Matches and chats are never touched.
 */
export function ProfileEditor({ startIndex = 1 }: { startIndex?: number }) {
  const { t } = useI18n();
  const { profile } = useStore();
  const [open, setOpen] = useState<SectionId | null>(null);
  const [saved, setSaved] = useState<SectionId | null>(null);
  if (!profile) return null;

  return (
    <section aria-label={t.profile.editInPlace}>
      <Mono as="h2" className="border-b border-line px-4 py-3 text-[12px] sm:px-5">
        {t.profile.editInPlace}
      </Mono>
      {ORDER.map((id, i) => (
        <Row
          key={id}
          index={String(startIndex + i).padStart(2, "0")}
          label={t.profile.sections[id]}
          open={open === id}
          saved={saved === id}
          onToggle={() => {
            setSaved(null);
            setOpen((o) => (o === id ? null : id));
          }}
          summary={<Summary id={id} profile={profile} />}
        >
          <Editor
            id={id}
            profile={profile}
            onDone={(didSave) => {
              setOpen(null);
              if (didSave) setSaved(id);
            }}
          />
        </Row>
      ))}
    </section>
  );
}

function Row({ index, label, summary, open, saved, onToggle, children }: { index: string; label: string; summary: ReactNode; open: boolean; saved: boolean; onToggle: () => void; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className={cn("border-b border-line", open && "bg-ink-2")}>
      <div className="flex items-start gap-4 px-4 py-4 sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[12px] tracking-[0.06em] text-paper uppercase">
            <span className="text-mist">{index} / </span>
            {label}
            {saved && <span className="ml-2 bg-cobalt px-1.5 py-0.5 text-[10px] text-white">✓ {t.profile.saved}</span>}
          </div>
          {!open && <div className="mt-2">{summary}</div>}
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className={cn("press h-9 shrink-0 border px-3 font-mono text-[11px] tracking-[0.06em] uppercase pointer-coarse:h-11", open ? "border-line text-mist hover:text-paper" : "border-line-strong text-paper hover:bg-card")}
        >
          [ {open ? t.common.cancel : t.common.edit} ]
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.18, ease: EASE }}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Read-only summaries

function Summary({ id, profile: p }: { id: SectionId; profile: Profile }) {
  const { t, locale } = useI18n();
  const none = <span className="text-[14px] text-dim">{t.profile.notSet}</span>;
  switch (id) {
    case "identity":
      return (
        <div className="flex items-center gap-3">
          <span className="relative block h-14 w-11 shrink-0 overflow-hidden bg-card-2">
            <Portrait person={p} sizes="44px" ratio={1.25} />
          </span>
          <div className="min-w-0">
            <p lang={personLang(p.displayName)} className="display truncate text-[1.6rem] text-paper">
              {p.displayName}, {p.age}
            </p>
            <p className="mono truncate text-[11px]">
              {cityLabel(p.city, locale)} · @{p.username}
              {p.letterboxd ? ` · letterboxd/${p.letterboxd}` : ""}
            </p>
          </div>
        </div>
      );
    case "mode":
      return <p className="font-mono text-[13px] tracking-[0.04em] text-paper uppercase">{modeText(p.mode, t)}</p>;
    case "favorites":
      return <MiniPosters films={p.favorites} />;
    case "topFive":
      return p.topFive?.length ? <MiniPosters films={p.topFive} /> : none;
    case "watchlist":
      return p.watchlist?.length ? <MiniPosters films={p.watchlist} /> : none;
    case "directors":
      return p.directors.length ? (
        <p className="font-mono text-[12px] tracking-[0.04em] text-paper uppercase">
          {p.directors.map((d, i) => (
            <span key={d}>
              {i > 0 && " · "}
              <span lang={personLang(d)}>{d}</span>
            </span>
          ))}
        </p>
      ) : (
        none
      );
    case "genres":
      return <p className="font-mono text-[12px] tracking-[0.04em] text-paper uppercase">{p.genres.map((g) => genreLabel(g, locale)).join(" · ")}</p>;
    case "hotTake": {
      const take = lt(p.hotTake, locale);
      return take ? <p className="text-[15px] leading-snug text-paper">“{take}”</p> : none;
    }
    case "lastWatched":
      return p.lastWatched ? (
        <p className="flex flex-wrap items-baseline gap-x-3 text-[15px] text-paper">
          <FilmTitle film={p.lastWatched.film} />
          <Stars rating={p.lastWatched.rating} className="text-[15px]" />
        </p>
      ) : (
        none
      );
    case "doubleFeature":
      return p.doubleFeature ? (
        <p className="text-[15px] leading-snug text-paper">
          <FilmTitle film={p.doubleFeature.film} />
          {lt(p.doubleFeature.note, locale) && <span className="text-mist"> · “{lt(p.doubleFeature.note, locale)}”</span>}
        </p>
      ) : (
        none
      );
  }
}

function MiniPosters({ films }: { films: Film[] }) {
  return (
    <ul className="flex gap-1.5">
      {films.map((f) => (
        <li key={f.id} className="w-10 shrink-0 sm:w-12">
          <FilmButton film={f}>
            <Poster film={f} sizes="48px" />
          </FilmButton>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Editors

function Editor({ id, profile, onDone }: { id: SectionId; profile: Profile; onDone: (saved: boolean) => void }) {
  const { saveProfile } = useStore();
  const save = async (patch: Partial<Profile>) => {
    await saveProfile({ ...profile, ...patch });
    onDone(true);
  };
  const cancel = () => onDone(false);
  switch (id) {
    case "identity":
      return <IdentityEditor profile={profile} onSave={save} onCancel={cancel} />;
    case "mode":
      return <ModeEditor value={profile.mode} onSave={(mode) => save({ mode })} onCancel={cancel} />;
    case "favorites":
      return <FilmsEditor initial={profile.favorites} max={4} exact onSave={(favorites) => save({ favorites })} onCancel={cancel} />;
    case "topFive":
      return <FilmsEditor initial={profile.topFive ?? []} max={5} onSave={(topFive) => save({ topFive: topFive.length ? topFive : undefined })} onCancel={cancel} />;
    case "watchlist":
      return <FilmsEditor initial={profile.watchlist ?? []} max={8} onSave={(watchlist) => save({ watchlist: watchlist.length ? watchlist : undefined })} onCancel={cancel} />;
    case "directors":
      return <DirectorsEditor initial={profile.directors} hints={profile.favorites.map((f) => f.director).filter(Boolean)} onSave={(directors) => save({ directors })} onCancel={cancel} />;
    case "genres":
      return <GenresEditor initial={profile.genres} onSave={(genres) => save({ genres })} onCancel={cancel} />;
    case "hotTake":
      return <HotTakeEditor initial={profile.hotTake} onSave={(hotTake) => save({ hotTake })} onCancel={cancel} />;
    case "lastWatched":
      return <LastWatchedEditor initial={profile.lastWatched} onSave={(lastWatched) => save({ lastWatched })} onCancel={cancel} />;
    case "doubleFeature":
      return <DoubleFeatureEditor initial={profile.doubleFeature} onSave={(doubleFeature) => save({ doubleFeature })} onCancel={cancel} />;
  }
}

/** `[ CANCEL ]  [ SAVE → ]` cells under every editor. */
function EditorBar({ onCancel, onSave, disabled, error }: { onCancel: () => void; onSave: () => void; disabled?: boolean; error?: string | null }) {
  const { t } = useI18n();
  return (
    <>
      {error && (
        <p role="alert" className="mx-4 mb-3 border-l-2 border-cobalt pl-2.5 font-mono text-[12px] text-paper sm:mx-5">
          {error}
        </p>
      )}
      <div className="grid grid-cols-[auto_1fr] border-t border-line">
        <button type="button" onClick={onCancel} className="cell-btn flex h-12 items-center border-r border-line px-4 font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card">
          <span>[ {t.common.cancel} ]</span>
        </button>
        <button type="button" onClick={onSave} disabled={disabled} className="cell-btn flex h-12 items-center justify-center bg-cobalt text-white hover:bg-cobalt-hover disabled:opacity-50">
          <span className="display text-[1.4rem]">
            {t.common.save} <span aria-hidden>→</span>
          </span>
        </button>
      </div>
    </>
  );
}

const pad = "px-4 pb-4 sm:px-5";

function Label({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1.5 block">
      <span className="font-mono text-[11px] tracking-[0.06em] text-paper uppercase">{children}</span>
      {hint && <span className="ml-2 text-[12px] text-mist">{hint}</span>}
    </span>
  );
}

function IdentityEditor({ profile, onSave, onCancel }: { profile: Profile; onSave: (p: Partial<Profile>) => void; onCancel: () => void }) {
  const { t, locale } = useI18n();
  const F = t.onboarding.fields;
  const [d, setD] = useState({
    displayName: profile.displayName,
    username: profile.username,
    age: String(profile.age),
    city: profile.city,
    letterboxd: profile.letterboxd ?? "",
    bio: lt(profile.bio, locale),
    photo: profile.photo ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => setD((x) => ({ ...x, [k]: v }));

  const submit = () => {
    const age = Number(d.age);
    if (!d.displayName.trim()) return setError(t.onboarding.errors.displayName);
    if (!USERNAME.test(d.username)) return setError(t.onboarding.errors.username);
    if (!Number.isInteger(age) || age < 18 || age > 120) return setError(t.onboarding.errors.age);
    if (!d.city.trim()) return setError(t.onboarding.errors.city);
    onSave({
      displayName: d.displayName.trim(),
      username: d.username,
      age,
      city: d.city.trim(),
      letterboxd: d.letterboxd.trim() || undefined,
      bio: d.bio.trim(),
      photo: d.photo || undefined,
    });
  };

  return (
    <div>
      <div className={cn(pad, "grid grid-cols-1 gap-4 sm:grid-cols-2")}>
        <div className="flex items-end gap-4 sm:col-span-2">
          <button type="button" onClick={() => file.current?.click()} className="press relative block aspect-[4/5] w-24 shrink-0 overflow-hidden border border-line bg-card-2" aria-label={d.photo ? F.photoChange : F.photoAdd}>
            {d.photo ? <Portrait person={{ displayName: d.displayName, photo: d.photo, favorites: profile.favorites }} sizes="96px" /> : <span className="grid h-full place-items-center font-mono text-[22px] text-mist">+</span>}
          </button>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => file.current?.click()} className="press h-9 border border-line-strong px-3 font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card pointer-coarse:h-11">
              {busy ? "…" : d.photo ? F.photoChange : F.photoAdd}
            </button>
            {d.photo && (
              <button type="button" onClick={() => set("photo", "")} className="press h-9 border border-line px-3 font-mono text-[11px] tracking-[0.06em] text-mist uppercase hover:text-paper pointer-coarse:h-11">
                {t.onboarding.remove}
              </button>
            )}
          </div>
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setBusy(true);
              try {
                set("photo", await preparePortrait(f));
              } catch {
                setError(F.photoError);
              } finally {
                setBusy(false);
              }
            }}
          />
        </div>
        <label>
          <Label>{F.displayName}</Label>
          <input className="field" value={d.displayName} onChange={(e) => set("displayName", e.target.value.slice(0, 60))} />
        </label>
        <label>
          <Label>{F.username}</Label>
          <input
            className="field"
            value={d.username}
            onChange={(e) =>
              set(
                "username",
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9._]/g, "")
                  .slice(0, 20),
              )
            }
            autoCapitalize="none"
            spellCheck={false}
          />
        </label>
        <label>
          <Label>{F.age}</Label>
          <input className="field tabular-nums" inputMode="numeric" value={d.age} onChange={(e) => set("age", e.target.value.replace(/\D/g, "").slice(0, 3))} />
        </label>
        <label>
          <Label>{F.city}</Label>
          <input className="field" value={d.city} onChange={(e) => set("city", e.target.value.slice(0, 80))} />
        </label>
        <label className="sm:col-span-2">
          <Label hint={F.letterboxdHint}>{F.letterboxd}</Label>
          <input className="field" value={d.letterboxd} onChange={(e) => set("letterboxd", e.target.value.replace(/[^A-Za-z0-9_]/g, "").slice(0, 40))} autoCapitalize="none" spellCheck={false} />
        </label>
        <label className="sm:col-span-2">
          <Label hint={`${d.bio.length}/240`}>{F.bio}</Label>
          <textarea className="field min-h-20 resize-none leading-relaxed" value={d.bio} onChange={(e) => set("bio", e.target.value.slice(0, 240))} rows={3} />
        </label>
      </div>
      <EditorBar onCancel={onCancel} onSave={submit} error={error} />
    </div>
  );
}

function ModeEditor({ value, onSave, onCancel }: { value: Mode; onSave: (m: Mode) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const [mode, setMode] = useState(value);
  return (
    <div>
      <div className={pad}>
        <div role="radiogroup" className="grid grid-cols-1 border border-line sm:grid-cols-3">
          {(["date", "buddy", "both"] as Mode[]).map((m, i) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={cn("cell-btn flex min-h-20 flex-col justify-between p-3 text-left", i > 0 && "border-t border-line sm:border-t-0 sm:border-l", mode === m ? "bg-cobalt text-white" : "text-paper hover:bg-card")}
            >
              <span className="display text-[1.8rem]">{t.modes[m]}</span>
              <span className={cn("text-[12.5px] leading-snug", mode === m ? "text-white/85" : "text-mist")}>{t.modeDescriptions[m]}</span>
            </button>
          ))}
        </div>
      </div>
      <EditorBar onCancel={onCancel} onSave={() => onSave(mode)} />
    </div>
  );
}

/** Slots of posters; tap a slot to pick or swap, × to remove. */
function FilmsEditor({ initial, max, exact = false, onSave, onCancel }: { initial: Film[]; max: number; exact?: boolean; onSave: (films: Film[]) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const [films, setFilms] = useState<Film[]>(initial.slice(0, max));
  const [slot, setSlot] = useState<number | null>(null);
  const valid = exact ? films.length === max : films.length <= max;

  const pick = (f: Film) => {
    if (slot === null) return;
    setFilms((list) => {
      const without = list.filter((x) => filmKey(x) !== filmKey(f));
      const next = [...without];
      if (slot < next.length) next[slot] = f;
      else next.push(f);
      return next.slice(0, max);
    });
    setSlot(null);
  };

  return (
    <div>
      <div className={pad}>
        <ul className={cn("grid max-w-2xl gap-2", max <= 4 ? "grid-cols-4" : max === 5 ? "grid-cols-5" : "grid-cols-4 sm:grid-cols-8")}>
          {Array.from({ length: max }, (_, i) => {
            const f = films[i];
            return (
              <li key={f?.id ?? `empty-${i}`} className="min-w-0">
                {f ? (
                  <div className="relative">
                    <button type="button" onClick={() => setSlot(i)} className="press block w-full" aria-label={`${t.onboarding.fields.change}: ${f.title}`}>
                      <Poster film={f} sizes="120px" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilms((list) => list.filter((_, j) => j !== i))}
                      aria-label={`${t.onboarding.remove} ${f.title}`}
                      className="press hit absolute top-1 right-1 grid h-7 w-7 place-items-center bg-ink font-mono text-[12px] text-paper hover:bg-cobalt"
                    >
                      ×
                    </button>
                  </div>
                ) : i === films.length ? (
                  <button
                    type="button"
                    onClick={() => setSlot(i)}
                    className="press grid aspect-[2/3] w-full place-items-center border border-dashed border-line-strong font-mono text-[10.5px] tracking-[0.06em] text-mist uppercase hover:border-cobalt hover:text-paper"
                  >
                    {t.profile.addFilm}
                  </button>
                ) : (
                  <span className="block aspect-[2/3] border border-line/60" aria-hidden />
                )}
              </li>
            );
          })}
        </ul>
        <p className="mono mt-3 text-[11px]">{exact ? t.profile.needFour : t.profile.maxFilms(max)}</p>
      </div>
      <EditorBar onCancel={onCancel} onSave={() => onSave(films)} disabled={!valid} />
      <Sheet open={slot !== null} onClose={() => setSlot(null)} wide title={t.onboarding.searchFilms}>
        {slot !== null && <FilmPicker onSelect={pick} selected={films} />}
      </Sheet>
    </div>
  );
}

function DirectorsEditor({ initial, hints, onSave, onCancel }: { initial: string[]; hints: string[]; onSave: (d: string[]) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const [value, setValue] = useState(initial);
  return (
    <div>
      <div className={pad}>
        <DirectorPicker value={value} onChange={setValue} hints={hints} />
      </div>
      <EditorBar onCancel={onCancel} onSave={() => onSave(value)} disabled={!value.length} error={value.length ? null : t.onboarding.errors.directors} />
    </div>
  );
}

function GenresEditor({ initial, onSave, onCancel }: { initial: Profile["genres"]; onSave: (g: Profile["genres"]) => void; onCancel: () => void }) {
  const { t, locale } = useI18n();
  const [value, setValue] = useState(initial);
  return (
    <div>
      <div className={cn(pad, "flex flex-wrap gap-2")}>
        {GENRES.map((g) => (
          <Chip key={g.id} active={value.includes(g.id)} onClick={() => setValue((v) => (v.includes(g.id) ? v.filter((x) => x !== g.id) : [...v, g.id]))}>
            {g.label[locale]}
          </Chip>
        ))}
      </div>
      <EditorBar onCancel={onCancel} onSave={() => onSave(value)} disabled={!value.length} error={value.length ? null : t.onboarding.errors.genres} />
    </div>
  );
}

function HotTakeEditor({ initial, onSave, onCancel }: { initial: Profile["hotTake"]; onSave: (v: string | undefined) => void; onCancel: () => void }) {
  const { t, locale } = useI18n();
  const [value, setValue] = useState(lt(initial, locale));
  return (
    <div>
      <div className={pad}>
        <textarea
          className="field min-h-24 resize-none text-[1.2rem] leading-snug"
          value={value}
          onChange={(e) => setValue(e.target.value.slice(0, 200))}
          placeholder={t.onboarding.fields.hotTakePh}
          aria-label={t.onboarding.fields.hotTake}
          rows={3}
        />
        <p className="mono mt-1.5 text-right text-[11px]">{value.length}/200</p>
      </div>
      <EditorBar onCancel={onCancel} onSave={() => onSave(value.trim() || undefined)} />
    </div>
  );
}

function SingleFilm({ film, onPick, onClear }: { film: Film | null; onPick: () => void; onClear: () => void }) {
  const { t } = useI18n();
  if (!film)
    return (
      <button type="button" onClick={onPick} className="press flex h-20 w-full items-center justify-center border border-dashed border-line-strong font-mono text-[12px] tracking-[0.06em] text-mist uppercase hover:border-cobalt hover:text-paper">
        [ + {t.onboarding.fields.chooseFilm} ]
      </button>
    );
  return (
    <div className="flex items-center gap-3 border border-line p-2.5">
      <button type="button" onClick={onPick} className="press w-12 shrink-0" aria-label={t.onboarding.fields.change}>
        <Poster film={film} sizes="48px" />
      </button>
      <p className="display min-w-0 flex-1 truncate text-[1.5rem] text-paper">
        <FilmTitle film={film} />
      </p>
      <button type="button" onClick={onClear} aria-label={t.onboarding.remove} className="press hit grid h-8 w-8 place-items-center font-mono text-mist hover:text-paper">
        ×
      </button>
    </div>
  );
}

function LastWatchedEditor({ initial, onSave, onCancel }: { initial: Profile["lastWatched"]; onSave: (v: Profile["lastWatched"]) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const [film, setFilm] = useState<Film | null>(initial?.film ?? null);
  const [rating, setRating] = useState(initial?.rating ?? 4);
  const [picking, setPicking] = useState(false);
  return (
    <div>
      <div className={cn(pad, "flex flex-col gap-3")}>
        <SingleFilm film={film} onPick={() => setPicking(true)} onClear={() => setFilm(null)} />
        {film && <StarInput value={rating} onChange={setRating} label={t.onboarding.fields.rating} />}
      </div>
      <EditorBar onCancel={onCancel} onSave={() => onSave(film ? { film, rating } : undefined)} />
      <Sheet open={picking} onClose={() => setPicking(false)} wide title={t.onboarding.fields.lastWatched}>
        {picking && (
          <FilmPicker
            onSelect={(f) => {
              setFilm(f);
              setPicking(false);
            }}
            selected={film ? [film] : []}
          />
        )}
      </Sheet>
    </div>
  );
}

function DoubleFeatureEditor({ initial, onSave, onCancel }: { initial: Profile["doubleFeature"]; onSave: (v: Profile["doubleFeature"]) => void; onCancel: () => void }) {
  const { t, locale } = useI18n();
  const [film, setFilm] = useState<Film | null>(initial?.film ?? null);
  const [note, setNote] = useState(lt(initial?.note, locale));
  const [picking, setPicking] = useState(false);
  return (
    <div>
      <div className={cn(pad, "flex flex-col gap-3")}>
        <SingleFilm film={film} onPick={() => setPicking(true)} onClear={() => setFilm(null)} />
        {film && (
          <input className="field" value={note} onChange={(e) => setNote(e.target.value.slice(0, 80))} placeholder={t.onboarding.fields.doubleFeatureNotePh} aria-label={t.onboarding.fields.doubleFeatureNote} />
        )}
      </div>
      <EditorBar onCancel={onCancel} onSave={() => onSave(film ? { film, note: note.trim() || undefined } : undefined)} />
      <Sheet open={picking} onClose={() => setPicking(false)} wide title={t.onboarding.fields.doubleFeature}>
        {picking && (
          <FilmPicker
            onSelect={(f) => {
              setFilm(f);
              setPicking(false);
            }}
            selected={film ? [film] : []}
          />
        )}
      </Sheet>
    </div>
  );
}
