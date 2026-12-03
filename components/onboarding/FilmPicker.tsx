"use client";

import { useEffect, useRef, useState } from "react";
import { useDebounced } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { searchCatalog, searchFilms, type CinemaSource } from "@/lib/tmdb";
import type { Film } from "@/lib/types";
import { cn, filmKey } from "@/lib/utils";
import { IconCheck, IconSearch, IconX } from "../ui/Icons";
import { Poster } from "../ui/Poster";
import { FilmRating } from "../ui/primitives";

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
          className="field h-12 pr-11 pl-10"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label={t.common.clear} className="press absolute top-1/2 right-1 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-mist hover:text-paper">
            <IconX size={16} />
          </button>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 text-[12px] text-dim">
        <span>{t.onboarding.searchHint}</span>
        <span className="inline-flex shrink-0 items-center gap-1.5" aria-live="polite">
          <span className={cn("h-1.5 w-1.5 rounded-full", result.source === "catalog" ? "bg-mist/50" : "bg-amber", loading && q && "animate-pulse")} />
          {loading && q ? t.onboarding.searching : sourceLabel}
        </span>
      </div>

      {showSuggestions && (
        <div>
          {suggestionsLabel && <p className="mb-3 text-[13px] font-medium text-paper">{suggestionsLabel}</p>}
          <Grid films={suggestions} selectedKeys={selectedKeys} onChoose={onSelect} />
          <div className="hairline-t my-6" />
        </div>
      )}

      {result.films.length ? (
        <div className={cn("transition-opacity duration-200", loading && q ? "opacity-55" : "opacity-100")}>
          <Grid films={result.films} selectedKeys={selectedKeys} onChoose={onSelect} />
        </div>
      ) : (
        <p className="py-12 text-center text-[14px] text-mist">{loading ? t.onboarding.searching : t.onboarding.noResults}</p>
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
              <div className={cn("relative rounded-md transition-shadow duration-200", isSelected && "ring-2 ring-amber ring-offset-2 ring-offset-ink-2")}>
                <Poster film={f} sizes="(min-width: 640px) 120px, 30vw" />
                {isSelected && (
                  <span className="absolute top-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-amber text-ink shadow">
                    <IconCheck size={13} />
                  </span>
                )}
              </div>
              <div className="mt-2 line-clamp-2 text-[12.5px] leading-tight text-paper">{f.title}</div>
              <div className="mt-0.5 flex items-baseline gap-1.5 text-[11.5px] text-dim tabular-nums">
                {f.year}
                <FilmRating film={f} className="text-mist" />
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
