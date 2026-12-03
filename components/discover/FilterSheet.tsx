"use client";

import { useState, type ReactNode } from "react";
import { ERAS, GENRES, VIBES } from "@/data/taxonomy";
import { activeFilterCount, candidateCities, matchesFilters } from "@/lib/filters";
import { useI18n } from "@/lib/i18n";
import { cityLabel, sameCity } from "@/lib/locale-text";
import { useStore } from "@/lib/store";
import { DEFAULT_FILTERS, type Filters, type Mode } from "@/lib/types";
import { Sheet } from "../ui/Sheet";
import { Chip } from "../ui/primitives";

export function FilterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { filters } = useStore();
  const { t } = useI18n();
  return (
    <Sheet open={open} onClose={onClose} side="right" title={t.filters.title}>
      {/* Remount on open so the draft starts from the saved filters */}
      {open && <FilterForm key="form" initial={filters} onClose={onClose} />}
    </Sheet>
  );
}

function FilterForm({ initial, onClose }: { initial: Filters; onClose: () => void }) {
  const { t, locale } = useI18n();
  const { setFilters, candidates, swipes, compat } = useStore();
  const [draft, setDraft] = useState<Filters>(initial);
  const swiped = new Set(swipes.map((s) => s.profileId));
  const count = candidates.filter((c) => !swiped.has(c.id) && matchesFilters(c, compat(c.id), draft)).length;

  const toggle = <K extends "genres" | "eras" | "vibes">(key: K, id: Filters[K][number]) =>
    setDraft((d) => {
      const list = d[key] as string[];
      return { ...d, [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
    });

  const pct = (draft.minScore / 90) * 100;
  const cities = candidateCities(candidates);
  return (
    <div className="flex flex-col">
      <FilterSection index="01" label={t.filters.city}>
        <div className="flex flex-wrap gap-2">
          <Chip active={draft.city === "any"} onClick={() => setDraft((d) => ({ ...d, city: "any" }))}>
            {t.filters.anyCity}
          </Chip>
          {cities.map(({ city, count }) => (
            <Chip key={city} active={draft.city !== "any" && sameCity(draft.city, city)} onClick={() => setDraft((d) => ({ ...d, city }))}>
              {cityLabel(city, locale)} <span className="tabular-nums opacity-70">{String(count).padStart(2, "0")}</span>
            </Chip>
          ))}
        </div>
      </FilterSection>

      <FilterSection index="02" label={t.filters.mode}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(["any", "date", "buddy", "both"] as const).map((m) => (
            <Chip key={m} active={draft.mode === m} onClick={() => setDraft((d) => ({ ...d, mode: m as "any" | Mode }))} className="justify-center">
              {t.modes[m]}
            </Chip>
          ))}
        </div>
      </FilterSection>

      <FilterSection index="03" label={t.filters.minScore} aside={<span className="display text-[2.4rem] text-paper tabular-nums">{t.common.percent(draft.minScore)}</span>}>
        <div className="relative h-6">
          <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-line" aria-hidden />
          <span className="absolute top-1/2 left-0 h-1 -translate-y-1/2 bg-cobalt" style={{ width: `${pct}%` }} aria-hidden />
          <input
            type="range"
            min={0}
            max={90}
            step={5}
            value={draft.minScore}
            onChange={(e) => setDraft((d) => ({ ...d, minScore: Number(e.target.value) }))}
            className="range absolute inset-0"
            aria-label={t.filters.minScore}
          />
        </div>
        <div className="mono mt-2 flex justify-between text-[11px]">
          <span>{t.common.percent(0)}</span>
          <span>{t.common.percent(45)}</span>
          <span>{t.common.percent(90)}</span>
        </div>
      </FilterSection>

      <FilterSection index="04" label={t.filters.genres}>
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <Chip key={g.id} active={draft.genres.includes(g.id)} onClick={() => toggle("genres", g.id)}>
              {g.label[locale]}
            </Chip>
          ))}
        </div>
      </FilterSection>

      <FilterSection index="05" label={t.filters.eras}>
        <div className="flex flex-wrap gap-2">
          {ERAS.map((e) => (
            <Chip key={e.id} active={draft.eras.includes(e.id)} onClick={() => toggle("eras", e.id)}>
              {e.label[locale]}
            </Chip>
          ))}
        </div>
      </FilterSection>

      <FilterSection index="06" label={t.filters.vibes}>
        <div className="flex flex-wrap gap-2">
          {VIBES.map((v) => (
            <Chip key={v.id} active={draft.vibes.includes(v.id)} onClick={() => toggle("vibes", v.id)}>
              {v.label[locale]}
            </Chip>
          ))}
        </div>
      </FilterSection>

      <div className="sticky bottom-0 -mx-5 -mb-5 grid grid-cols-[auto_1fr] border-t border-line bg-ink pb-[env(safe-area-inset-bottom)] md:-mx-6">
        <button
          type="button"
          onClick={() => setDraft(DEFAULT_FILTERS)}
          disabled={activeFilterCount(draft) === 0}
          className="cell-btn flex h-16 items-center border-r border-line px-5 font-mono text-[12px] tracking-[0.06em] text-paper uppercase hover:bg-card disabled:text-dim"
        >
          <span>[ {t.filters.reset} ]</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setFilters(draft);
            onClose();
          }}
          className="cell-btn flex h-16 items-center justify-center bg-cobalt px-5 text-white hover:bg-cobalt-hover"
        >
          <span className="display text-[1.7rem] tabular-nums">
            {t.filters.showing(count)} <span aria-hidden>→</span>
          </span>
        </button>
      </div>
    </div>
  );
}

function FilterSection({ index, label, aside, children }: { index: string; label: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="-mx-5 border-b border-line px-5 py-5 first:pt-1 md:-mx-6 md:px-6">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h3 className="mono text-[12px]">
          {index} / {label}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}
