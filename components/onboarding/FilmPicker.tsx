"use client";

import { useEffect, useRef, useState } from "react";
import { useDebounced } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { searchCatalog, searchFilms, type CinemaSource } from "@/lib/tmdb";
import type { Film } from "@/lib/types";
import { cn, filmKey } from "@/lib/utils";
import { IconSearch } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { FilmCaption, FilmRating, FilmTitle, Mono } from "../ui/primitives";

/**
 * Searchable poster grid. Any film on IMDb (or TMDB, when the server has a
 * key) can be found and picked; results come back with real posters and are
 * merged with the curated catalog. Offline, it searches the catalog.
 */
export function FilmPicker({
  onSelect,
  selected = [],
  suggestions,
  suggestionsLabel,
  autoFocus = true,
}: {
  onSelect: (film: Film) => void;
  selected?: Film[];
  suggestions?: Film[];
  suggestionsLabel?: string;
  autoFocus?: boolean;
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim(), 240);
  const [result, setResult] = useState<{ query: string; films: Film[]; source: CinemaSource }>(() => ({ query: "", films: searchCatalog(""), source: "catalog" }));
  const loading = result.query !== q;
  const input = useRef<HTMLInputElement>(null);
  const selectedKeys = new Set(selected.map(filmKey));

  useEffect(() => {
    if (autoFocus && window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const ctrl = new AbortController();
    searchFilms(q, ctrl.signal)
      .then((r) => setResult({ query: q, ...r }))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [q]);

  const showSuggestions = !query && suggestions && suggestions.length > 0;
  const sourceLabel = result.source === "tmdb" ? t.onboarding.sourceTmdb : result.source === "imdb" ? t.onboarding.sourceImdb : t.onboarding.sourceCatalog;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <IconSearch size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-dim" />
        <input
          ref={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.onboarding.searchFilms}
          aria-label={t.onboarding.searchFilms}
          className="field h-12 pr-24 pl-10"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label={t.common.clear} className="press absolute top-1/2 right-1 grid h-10 -translate-y-1/2 place-items-center px-2 font-mono text-[11px] tracking-[0.06em] text-mist uppercase hover:text-paper">
            [ {t.common.clear} ]
          </button>
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <Mono className="text-[11px]">{t.onboarding.searchHint}</Mono>
        <span className="inline-flex shrink-0 items-center gap-2 font-mono text-[11px] tracking-[0.06em] text-paper uppercase" aria-live="polite">
          <span className={cn("h-2 w-2", result.source === "catalog" ? "bg-mist" : "bg-cobalt", loading && q && "animate-pulse")} />
          {loading && q ? t.onboarding.searching : sourceLabel}
        </span>
      </div>

      {showSuggestions && (
        <div>
          {suggestionsLabel && <Mono className="mb-3">{suggestionsLabel}</Mono>}
          <Grid films={suggestions} selectedKeys={selectedKeys} onChoose={onSelect} />
          <div className="my-6 border-t border-line" />
        </div>
      )}

      {result.films.length ? (
        <div className={cn("transition-opacity duration-200", loading && q ? "opacity-55" : "opacity-100")}>
          <Grid films={result.films} selectedKeys={selectedKeys} onChoose={onSelect} />
        </div>
      ) : (
        <Mono className="py-12 text-center">{loading ? t.onboarding.searching : t.onboarding.noResults}</Mono>
      )}
    </div>
  );
}

function Grid({ films, selectedKeys, onChoose }: { films: Film[]; selectedKeys: Set<string>; onChoose: (f: Film) => void }) {
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4">
      {films.map((f) => {
        const isSelected = selectedKeys.has(filmKey(f));
        return (
          <li key={f.id}>
            <button type="button" onClick={() => onChoose(f)} aria-pressed={isSelected} className="group press block w-full text-left">
              <div className={cn("relative border p-[3px] transition-colors duration-150", isSelected ? "border-cobalt bg-cobalt" : "border-line group-hover:border-line-strong")}>
                <Poster film={f} sizes="(min-width: 640px) 120px, 30vw" />
                {isSelected && <span className="absolute top-1 left-1 bg-cobalt px-1.5 py-1 font-mono text-[9px] leading-none tracking-[0.06em] text-white uppercase">✓</span>}
              </div>
              <div className="mt-2 line-clamp-2 text-[13px] leading-tight text-paper">
                <FilmTitle film={f} />
              </div>
              <div className="mono mt-1 flex items-baseline gap-1.5 text-[10.5px]">
                <span className="truncate"><FilmCaption film={f} /></span>
                <FilmRating film={f} className="shrink-0" />
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
