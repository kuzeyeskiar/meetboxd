"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useDebounced } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { enrichFilm, isTmdbEnabled, searchCatalog, searchFilms } from "@/lib/tmdb";
import type { Film } from "@/lib/types";
import { cn, filmKey } from "@/lib/utils";
import { IconCheck, IconSearch, IconX } from "../ui/Icons";
import { Poster } from "../ui/Poster";

/**
 * Searchable film grid. Live TMDB results when a key is configured,
 * otherwise the built-in catalog.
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
  const q = useDebounced(query, 220);
  const [result, setResult] = useState<{ query: string; films: Film[]; source: "tmdb" | "catalog" }>(() => ({
    query: "",
    films: searchCatalog(""),
    source: "catalog",
  }));
  const { films: results, source } = result;
  const loading = result.query !== q;
  const [busyId, setBusyId] = useState<string | null>(null);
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

  const choose = async (f: Film) => {
    if (f.tmdbId && !f.director) {
      setBusyId(f.id);
      const full = await enrichFilm(f);
      setBusyId(null);
      onSelect(full);
    } else onSelect(f);
  };

  const showSuggestions = !query && suggestions && suggestions.length > 0;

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
          className="field h-12 pr-10 pl-10"
          type="search"
          enterKeyHint="search"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label={t.common.clear} className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-mist hover:text-paper">
            <IconX size={16} />
          </button>
        )}
      </div>
      <div className="flex items-center justify-between text-[11px] text-dim">
        <span>{t.onboarding.searchHint}</span>
        <span className="inline-flex items-center gap-1.5">
          <span className={cn("h-1.5 w-1.5 rounded-full", isTmdbEnabled() && source === "tmdb" ? "bg-green" : "bg-mist/50", loading && "animate-pulse")} />
          {isTmdbEnabled() ? t.onboarding.tmdbLive : t.onboarding.tmdbOffline}
        </span>
      </div>

      {showSuggestions && (
        <div>
          {suggestionsLabel && <p className="eyebrow mb-2.5">{suggestionsLabel}</p>}
          <Grid films={suggestions} selectedKeys={selectedKeys} busyId={busyId} onChoose={choose} />
          <div className="my-5 h-px bg-line" />
        </div>
      )}

      {results.length ? (
        <Grid films={results} selectedKeys={selectedKeys} busyId={busyId} onChoose={choose} />
      ) : (
        <p className="py-10 text-center text-sm text-mist">{t.onboarding.noResults}</p>
      )}
    </div>
  );
}

function Grid({ films, selectedKeys, busyId, onChoose }: { films: Film[]; selectedKeys: Set<string>; busyId: string | null; onChoose: (f: Film) => void }) {
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
      {films.map((f, i) => {
        const isSelected = selectedKeys.has(filmKey(f));
        return (
          <motion.li key={f.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.015 }}>
            <button
              type="button"
              onClick={() => onChoose(f)}
              aria-pressed={isSelected}
              className="group block w-full text-left"
            >
              <div className={cn("relative rounded-lg transition-transform duration-200 group-hover:-translate-y-0.5", isSelected && "ring-2 ring-green ring-offset-2 ring-offset-ink-2")}>
                <Poster film={f} rounded="rounded-lg" />
                {isSelected && (
                  <span className="absolute top-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-green text-ink">
                    <IconCheck size={14} strokeWidth={3} />
                  </span>
                )}
                {busyId === f.id && <span className="absolute inset-0 animate-pulse rounded-lg bg-black/40" />}
              </div>
              <div className="mt-1.5 line-clamp-2 text-[12px] leading-tight font-medium text-paper">{f.title}</div>
              <div className="text-[11px] text-dim tabular-nums">{f.year}</div>
            </button>
          </motion.li>
        );
      })}
    </ul>
  );
}
