"use client";

import { useState } from "react";
import { ERAS, GENRES, VIBES } from "@/data/taxonomy";
import { activeFilterCount, matchesFilters } from "@/lib/filters";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { DEFAULT_FILTERS, type Filters, type Mode } from "@/lib/types";
import { Sheet } from "../ui/Sheet";
import { Button, Chip } from "../ui/primitives";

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

  return (
    <div className="flex flex-col gap-8">
      {activeFilterCount(draft) > 0 && (
        <button type="button" onClick={() => setDraft(DEFAULT_FILTERS)} className="-mt-1 self-start text-[13px] text-mist underline-offset-4 hover:text-paper hover:underline">
          {t.filters.reset} · {t.filters.active(activeFilterCount(draft))}
        </button>
      )}

      <section>
        <h3 className="mb-3 text-[13px] font-medium text-paper">{t.filters.mode}</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(["any", "date", "buddy", "both"] as const).map((m) => (
            <Chip key={m} active={draft.mode === m} onClick={() => setDraft((d) => ({ ...d, mode: m as "any" | Mode }))} className="justify-center">
              {t.modes[m]}
            </Chip>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-[13px] font-medium text-paper">{t.filters.minScore}</h3>
          <span className="font-serif text-[1.6rem] leading-none text-amber tabular-nums">{t.common.percent(draft.minScore)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={90}
          step={5}
          value={draft.minScore}
          onChange={(e) => setDraft((d) => ({ ...d, minScore: Number(e.target.value) }))}
          className="range"
          style={{ ["--fill" as string]: `${(draft.minScore / 90) * 100}%` }}
          aria-label={t.filters.minScore}
        />
        <div className="mt-2 flex justify-between text-[11px] text-dim tabular-nums">
          <span>{t.common.percent(0)}</span>
          <span>{t.common.percent(45)}</span>
          <span>{t.common.percent(90)}</span>
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-[13px] font-medium text-paper">{t.filters.genres}</h3>
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <Chip key={g.id} active={draft.genres.includes(g.id)} onClick={() => toggle("genres", g.id)}>
              {g.label[locale]}
            </Chip>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-[13px] font-medium text-paper">{t.filters.era}</h3>
        <p className="mb-2 text-[12.5px] text-mist">{t.filters.eras}</p>
        <div className="flex flex-wrap gap-2">
          {ERAS.map((e) => (
            <Chip key={e.id} active={draft.eras.includes(e.id)} onClick={() => toggle("eras", e.id)}>
              {e.label[locale]}
            </Chip>
          ))}
        </div>
        <p className="mt-5 mb-2 text-[12.5px] text-mist">{t.filters.vibes}</p>
        <div className="flex flex-wrap gap-2">
          {VIBES.map((v) => (
            <Chip key={v.id} active={draft.vibes.includes(v.id)} onClick={() => toggle("vibes", v.id)}>
              {v.label[locale]}
            </Chip>
          ))}
        </div>
      </section>

      <div className="sticky bottom-0 -mx-6 border-t border-line bg-ink-2/95 px-6 pt-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur">
        <Button
          className="w-full"
          size="lg"
          onClick={() => {
            setFilters(draft);
            onClose();
          }}
        >
          {t.filters.showing(count)}
        </Button>
      </div>
    </div>
  );
}
