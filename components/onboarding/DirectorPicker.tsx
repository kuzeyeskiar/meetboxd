"use client";

import { useMemo, useState } from "react";
import { CATALOG_DIRECTORS } from "@/data/films";
import { useI18n } from "@/lib/i18n";
import { normalize, uniqueBy } from "@/lib/utils";
import { IconPlus, IconX } from "../ui/Icons";

export function DirectorPicker({ value, onChange, hints = [], max = 3 }: { value: string[]; onChange: (v: string[]) => void; hints?: string[]; max?: number }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const full = value.length >= max;

  const suggestions = useMemo(() => {
    const pool = uniqueBy([...hints, ...CATALOG_DIRECTORS], normalize).filter((d) => !value.some((v) => normalize(v) === normalize(d)));
    const q = normalize(query);
    return (q ? pool.filter((d) => normalize(d).includes(q)) : pool).slice(0, 12);
  }, [hints, value, query]);

  const add = (d: string) => {
    const name = d.trim().replace(/\s+/g, " ");
    if (!name || full || value.some((v) => normalize(v) === normalize(name))) return;
    onChange([...value, name]);
    setQuery("");
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-11 flex-wrap gap-2">
        {value.map((d, i) => (
          <span key={d} className="inline-flex h-10 items-center gap-2 rounded-full border border-green/40 bg-green/10 pr-1.5 pl-3.5 text-green">
            <span className="text-[11px] font-bold tabular-nums opacity-70">{i + 1}</span>
            <span className="font-serif text-[1.05rem] italic text-paper">{d}</span>
            <button type="button" aria-label={`${t.onboarding.remove} ${d}`} onClick={() => onChange(value.filter((x) => x !== d))} className="grid h-7 w-7 place-items-center rounded-full text-mist hover:bg-white/10 hover:text-paper">
              <IconX size={14} />
            </button>
          </span>
        ))}
        {Array.from({ length: Math.max(0, max - value.length) }).map((_, i) => (
          <span key={`empty-${i}`} className="inline-flex h-10 w-28 items-center justify-center rounded-full border border-dashed border-line-strong text-[11px] text-dim tabular-nums">
            {value.length + i + 1}
          </span>
        ))}
      </div>
      {!full && (
        <>
          <div className="relative">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add(suggestions[0] && normalize(suggestions[0]).startsWith(normalize(query)) ? suggestions[0] : query);
                }
              }}
              placeholder={t.onboarding.fields.directorPh}
              aria-label={t.onboarding.fields.directors}
              className="field h-11"
            />
            {query.trim() && (
              <button type="button" onClick={() => add(query)} className="absolute top-1/2 right-1.5 inline-flex h-8 -translate-y-1/2 items-center gap-1 rounded-full bg-white/8 px-3 text-[12px] font-medium text-paper hover:bg-white/12">
                <IconPlus size={14} /> {query.trim()}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((d) => (
              <button key={d} type="button" onClick={() => add(d)} className="h-8 rounded-full border border-line px-3 text-[12.5px] text-mist transition-colors hover:border-line-strong hover:text-paper">
                {d}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
