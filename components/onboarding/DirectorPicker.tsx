"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { directorProfile } from "@/lib/cinema/catalog";
import { useDebounced } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { portraitLoader } from "@/lib/images";
import { searchCatalogDirectors, searchDirectors, type DirectorResult } from "@/lib/tmdb";
import { personLang } from "@/lib/locale-text";
import { cn, normalize, uniqueBy } from "@/lib/utils";


/**
 * Up to three directors. Type any name: it searches IMDb (or TMDB) live and
 * comes back with real portraits; curated directors carry their signature films.
 */
export function DirectorPicker({ value, onChange, hints = [], max = 3 }: { value: string[]; onChange: (v: string[]) => void; hints?: string[]; max?: number }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim(), 240);
  const [remote, setRemote] = useState<{ query: string; directors: DirectorResult[] }>({ query: "", directors: [] });
  const full = value.length >= max;
  const chosen = (name: string) => value.some((v) => normalize(v) === normalize(name));

  useEffect(() => {
    if (normalize(q).length < 2) return;
    const ctrl = new AbortController();
    searchDirectors(q, ctrl.signal)
      .then((r) => setRemote({ query: q, directors: r.directors }))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [q]);

  const typing = normalize(query).length >= 2;
  const loading = typing && remote.query !== q;

  const results = useMemo(() => {
    if (!typing) return [];
    const local = searchCatalogDirectors(query, 6);
    const live = remote.query === q ? remote.directors : [];
    return uniqueBy([...live, ...local], (d) => d.imdbId ?? normalize(d.name))
      .filter((d) => !chosen(d.name))
      .slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `chosen` reads `value`
  }, [typing, query, q, remote, value]);

  const suggestions = useMemo(() => {
    const names = uniqueBy([...hints, ...searchCatalogDirectors("", 40).map((d) => d.name)], normalize).filter((d) => !chosen(d));
    return names.slice(0, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `chosen` reads `value`
  }, [hints, value]);

  const add = (name: string) => {
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean || full || chosen(clean)) return;
    onChange([...value, clean]);
    setQuery("");
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Chosen */}
      <ol className="flex min-h-12 flex-wrap gap-2">
        {value.map((d, i) => (
          <li key={d} className="inline-flex h-12 items-center gap-2.5 border border-cobalt bg-cobalt pr-1 pl-1 text-white">
            <DirectorFace name={d} size={40} />
            <span className="font-mono text-[11px] tabular-nums opacity-80">{String(i + 1).padStart(2, "0")}</span>
            <span lang={personLang(d)} className="font-mono text-[12px] tracking-[0.04em] uppercase">
              {d}
            </span>
            <button
              type="button"
              aria-label={`${t.onboarding.remove} ${d}`}
              onClick={() => onChange(value.filter((x) => x !== d))}
              className="press hit grid h-9 w-9 place-items-center font-mono text-[14px] text-white/80 hover:bg-cobalt-hover hover:text-white"
            >
              ×
            </button>
          </li>
        ))}
        {Array.from({ length: Math.max(0, max - value.length) }).map((_, i) => (
          <li key={`empty-${i}`} className="inline-flex h-12 w-28 items-center justify-center border border-dashed border-line-strong font-mono text-[11px] text-dim tabular-nums">
            {String(value.length + i + 1).padStart(2, "0")}
          </li>
        ))}
      </ol>

      {!full && (
        <>
          <div className="relative">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add(results[0] && normalize(results[0].name).startsWith(normalize(query)) ? results[0].name : query);
                }
              }}
              placeholder={t.onboarding.fields.directorPh}
              aria-label={t.onboarding.fields.directors}
              className="field h-12"
              autoComplete="off"
              spellCheck={false}
            />
            {loading && <span className="absolute top-1/2 right-4 h-2 w-2 -translate-y-1/2 animate-pulse bg-cobalt" aria-hidden />}
          </div>

          {typing ? (
            <ul className="flex flex-col border border-line">
              {results.map((d, i) => (
                <li key={d.id} className={cn(i > 0 && "border-t border-line")}>
                  <button type="button" onClick={() => add(d.name)} className="cell-btn flex w-full items-center gap-3.5 px-3 py-2.5 text-left hover:bg-card">
                    <DirectorFace name={d.name} photo={d.photo} size={44} />
                    <span className="min-w-0 flex-1">
                      <span lang={personLang(d.name)} className="block truncate font-mono text-[13px] tracking-[0.04em] text-paper uppercase">
                        {d.name}
                      </span>
                      <span className="block truncate text-[13px] text-mist">{[d.role, d.knownFor.slice(0, 2).join(", ")].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[18px] font-extralight text-mist">+</span>
                  </button>
                </li>
              ))}
              {!results.some((d) => normalize(d.name) === normalize(query)) && (
                <li className={cn(results.length > 0 && "border-t border-line")}>
                  <button type="button" onClick={() => add(query)} className="cell-btn flex w-full items-center gap-3 px-3 py-3 text-left font-mono text-[12px] tracking-[0.04em] text-mist uppercase hover:bg-card hover:text-paper">
                    <span>+ {t.onboarding.addDirector(query.trim())}</span>
                  </button>
                </li>
              )}
            </ul>
          ) : (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((d) => (
                <button
                  key={d}
                  type="button"
                  lang={personLang(d)}
                  onClick={() => add(d)}
                  className="press inline-flex h-10 items-center gap-2 border border-line pr-3 pl-0 font-mono text-[11px] tracking-[0.04em] text-mist uppercase hover:border-line-strong hover:text-paper"
                >
                  <DirectorFace name={d} size={32} />
                  {d}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Real portrait when we have one; otherwise nothing (never initials). */
function DirectorFace({ name, photo, size }: { name: string; photo?: string; size: number }) {
  const src = photo ?? directorProfile(name)?.photo;
  if (!src) return <span className="shrink-0" style={{ width: 4 }} aria-hidden />;
  return (
    <span className="relative shrink-0 overflow-hidden bg-card-2" style={{ width: size, height: size }}>
      <Image src={src} alt="" loader={portraitLoader} fill sizes={`${size}px`} className="object-cover object-top grayscale" />
    </span>
  );
}
