"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FILMS } from "@/data/films";
import { DIRECTORS, ERAS, GENRES } from "@/data/taxonomy";
import { catalogCountries, DEFAULT_ARCHIVE_QUERY, filmsBy, filterArchive, followersOf, loveCounts, TURKISH, type ArchiveQuery, type ArchiveSort } from "@/lib/archive";
import { useDossier } from "@/lib/dossier";
import { useDebounced } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { countryLabel, personLang } from "@/lib/locale-text";
import { useStore } from "@/lib/store";
import { searchFilms } from "@/lib/tmdb";
import type { Film } from "@/lib/types";
import { cn, filmKey, normalize } from "@/lib/utils";
import { DirectorFace } from "../dossier/DirectorFace";
import { FilmButton } from "../dossier/FilmButton";
import { IconSearch } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { captionLang, filmCaption, FilmTitle, Mono } from "../ui/primitives";

type Tab = "films" | "auteurs";

const TURKISH_COUNT = FILMS.filter((f) => f.country === "Türkiye").length;
const COUNTRIES = catalogCountries(FILMS);
const AUTEURS_IN_ARCHIVE = DIRECTORS.filter((d) => filmsBy(d.name, FILMS).length > 0)
  .map((d) => d.name)
  .sort((a, b) => a.localeCompare(b));

/** THE SCREENING ROOM: the whole curated catalog, filterable, plus live IMDb search and an auteur index. */
export function ArchiveView() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("films");
  const [q, setQ] = useState<ArchiveQuery>(DEFAULT_ARCHIVE_QUERY);
  const set = <K extends keyof ArchiveQuery>(k: K, v: ArchiveQuery[K]) => setQ((x) => ({ ...x, [k]: v }));

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <header className="flex flex-col gap-3 border-b border-line px-4 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-5 lg:py-6">
        <div>
          <Mono className="text-[11px]">{t.archive.eyebrow} / 01</Mono>
          <h1 className="display mt-2 text-[3.4rem] text-paper sm:text-[4.6rem] lg:text-[5.6rem]">{t.archive.title}</h1>
        </div>
        <p className="mono text-[12px] sm:pb-2 sm:text-[13px]">{t.archive.stats(FILMS.length, DIRECTORS.length, TURKISH_COUNT)}</p>
      </header>

      <div className="sticky top-0 z-20 border-b border-line bg-ink">
        <div className="grid grid-cols-2 sm:grid-cols-[auto_auto_1fr]">
          {(["films", "auteurs"] as Tab[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={cn("cell-btn relative flex h-12 items-center border-r border-line px-4 font-mono text-[12px] tracking-[0.06em] uppercase sm:px-5", tab === id ? "text-paper" : "text-mist hover:bg-card hover:text-paper")}
            >
              <span>[ {t.archive.tabs[id]} ]</span>
              {tab === id && <span className="absolute inset-x-0 bottom-0 h-1 bg-cobalt" aria-hidden />}
            </button>
          ))}
          <label className="relative col-span-2 flex min-w-0 items-center border-t border-line sm:col-span-1 sm:border-t-0">
            <IconSearch size={16} className="pointer-events-none absolute left-3 text-dim" />
            <input
              type="search"
              value={q.query}
              onChange={(e) => set("query", e.target.value)}
              placeholder={tab === "films" ? t.archive.searchPh : t.archive.searchAuteursPh}
              aria-label={tab === "films" ? t.archive.searchPh : t.archive.searchAuteursPh}
              className="h-12 w-full min-w-0 bg-ink pr-3 pl-9 text-[15px] text-paper outline-none placeholder:text-dim focus:bg-card"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </div>
        {tab === "films" && <FilterBar q={q} set={set} reset={() => setQ({ ...DEFAULT_ARCHIVE_QUERY, query: q.query })} />}
      </div>

      {tab === "films" ? <FilmGrid q={q} /> : <AuteurGrid query={q.query} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Filters

function FilterBar({ q, set, reset }: { q: ArchiveQuery; set: <K extends keyof ArchiveQuery>(k: K, v: ArchiveQuery[K]) => void; reset: () => void }) {
  const { t, locale } = useI18n();
  const active = q.genre !== "any" || q.era !== "any" || q.country !== "any" || q.auteur !== "any";
  return (
    <div className="no-scrollbar flex overflow-x-auto border-t border-line">
      <Select label={t.archive.filters.genre} value={q.genre} onChange={(v) => set("genre", v as ArchiveQuery["genre"])}>
        <option value="any">{t.archive.any}</option>
        {GENRES.map((g) => (
          <option key={g.id} value={g.id}>
            {g.label[locale]}
          </option>
        ))}
      </Select>
      <Select label={t.archive.filters.era} value={q.era} onChange={(v) => set("era", v as ArchiveQuery["era"])}>
        <option value="any">{t.archive.any}</option>
        {ERAS.map((e) => (
          <option key={e.id} value={e.id}>
            {e.label[locale]}
          </option>
        ))}
      </Select>
      <Select label={t.archive.filters.country} value={q.country} onChange={(v) => set("country", v)}>
        <option value="any">{t.archive.any}</option>
        <option value={TURKISH}>★ {t.archive.turkish}</option>
        {COUNTRIES.map(({ country, count }) => (
          <option key={country} value={country}>
            {countryLabel(country, locale)} ({count})
          </option>
        ))}
      </Select>
      <Select label={t.archive.filters.auteur} value={q.auteur} onChange={(v) => set("auteur", v)}>
        <option value="any">{t.archive.any}</option>
        {AUTEURS_IN_ARCHIVE.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </Select>
      <Select label={t.archive.filters.sort} value={q.sort} onChange={(v) => set("sort", v as ArchiveSort)}>
        {(Object.keys(t.archive.sorts) as ArchiveSort[]).map((s) => (
          <option key={s} value={s}>
            {t.archive.sorts[s]}
          </option>
        ))}
      </Select>
      {active && (
        <button type="button" onClick={reset} className="cell-btn flex shrink-0 items-center border-l border-line px-4 font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card">
          <span>[ {t.archive.clear} ]</span>
        </button>
      )}
    </div>
  );
}

/** A native select dressed as a 1px grid cell: `GENRE ▾ DRAMA`. */
function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  const on = value !== "any" && label !== "";
  return (
    <label className={cn("relative flex h-12 shrink-0 items-center gap-2 border-r border-line pr-8 pl-4 hover:bg-card", on && "bg-card")}>
      <span className="font-mono text-[11px] tracking-[0.06em] text-mist uppercase">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="h-12 max-w-[11rem] cursor-pointer appearance-none truncate bg-transparent font-mono text-[12px] tracking-[0.04em] text-paper uppercase outline-none"
      >
        {children}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-3 font-mono text-[11px] text-mist">
        ▾
      </span>
    </label>
  );
}

// ---------------------------------------------------------------------------
// Films

function FilmGrid({ q }: { q: ArchiveQuery }) {
  const { t } = useI18n();
  const { candidates } = useStore();
  const loved = useMemo(() => loveCounts(candidates), [candidates]);
  const films = useMemo(() => filterArchive(FILMS, q, loved), [q, loved]);
  const live = useLive(q.query);
  const liveExtra = useMemo(() => {
    const known = new Set(FILMS.map(filmKey));
    return live.films.filter((f) => !known.has(filmKey(f)) && f.posterUrl);
  }, [live.films]);

  return (
    <div>
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5 sm:px-5">
        <Mono className="text-[11px]">{t.archive.showing(films.length, FILMS.length)}</Mono>
        {live.loading && <Mono className="text-[11px] text-paper">{t.archive.searching}</Mono>}
      </div>
      {films.length ? <PosterGrid films={films} loved={loved} /> : <p className="mono px-4 py-16 text-center sm:px-5">{t.archive.noResults}</p>}
      {liveExtra.length > 0 && (
        <section className="border-t border-line">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
            <Mono as="h2" className="text-[12px] text-paper">
              {t.archive.live}
            </Mono>
            <Mono className="text-[11px]">{t.archive.liveHint}</Mono>
          </div>
          <PosterGrid films={liveExtra} loved={loved} />
        </section>
      )}
    </div>
  );
}

/** Live IMDb/TMDB results for 2+ character queries (debounced). */
function useLive(query: string) {
  const q = useDebounced(query.trim(), 300);
  const [state, setState] = useState<{ q: string; films: Film[] }>({ q: "", films: [] });
  useEffect(() => {
    if (normalize(q).length < 2) return;
    const ctrl = new AbortController();
    searchFilms(q, ctrl.signal)
      .then((r) => setState({ q, films: r.source === "catalog" ? [] : r.films }))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [q]);
  const active = normalize(q).length >= 2;
  return { films: active && state.q === q ? state.films : [], loading: active && state.q !== q };
}

/** The contact sheet: 1px rules between cells (a gap over the line colour). */
function PosterGrid({ films, loved }: { films: Film[]; loved: Map<string, number> }) {
  const { t } = useI18n();
  return (
    <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
      {films.map((f, i) => {
        const n = loved.get(filmKey(f)) ?? 0;
        return (
          <li key={f.id} className="bg-ink">
            <FilmButton film={f} className="group flex h-full flex-col p-3 hover:bg-card sm:p-4">
              <div className="relative">
                <Poster film={f} sizes="(min-width: 1280px) 14vw, (min-width: 1024px) 16vw, (min-width: 768px) 24vw, (min-width: 640px) 32vw, 48vw" preload={i < 6} />
                {n > 0 && (
                  <span className="absolute top-1.5 left-1.5 bg-cobalt px-1.5 py-1 font-mono text-[9.5px] leading-none tracking-[0.06em] text-white uppercase tabular-nums">{t.archive.cinephiles(n)}</span>
                )}
              </div>
              <span className="mt-2.5 line-clamp-2 text-[14px] leading-tight text-paper">
                <FilmTitle film={f} />
              </span>
              <span lang={captionLang(f)} className="mono mt-1 line-clamp-1 text-[10.5px]">
                {filmCaption(f)}
              </span>
            </FilmButton>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Auteurs

function AuteurGrid({ query }: { query: string }) {
  const { t } = useI18n();
  const { candidates } = useStore();
  const { openAuteur } = useDossier();
  const rows = useMemo(() => {
    const qn = normalize(query);
    return DIRECTORS.filter((d) => !qn || normalize(d.name).includes(qn))
      .map((d) => ({ d, films: filmsBy(d.name, FILMS).length, followers: followersOf(d.name, candidates).length }))
      .sort((a, b) => b.followers - a.followers || b.films - a.films || a.d.name.localeCompare(b.d.name));
  }, [query, candidates]);

  return (
    <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
      {rows.map(({ d, films, followers }) => (
        <li key={d.name} className="bg-ink">
          <button type="button" onClick={() => openAuteur(d.name)} className="cell-btn flex h-full w-full flex-col p-3 text-left hover:bg-card sm:p-4">
            <DirectorFace name={d.name} fill />
            <span lang={personLang(d.name)} className="mt-2.5 line-clamp-2 font-mono text-[12px] leading-tight tracking-[0.04em] text-paper uppercase">
              {d.name}
            </span>
            <span className="mono mt-1 text-[10.5px]">
              {t.archive.filmsCount(films)}
              {followers > 0 && <span className="text-paper"> · {t.archive.followers(followers)}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
