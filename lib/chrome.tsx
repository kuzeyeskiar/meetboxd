"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { matchesFilters } from "./filters";
import { useStore } from "./store";

/**
 * UI state shared between the app chrome (top nav) and a screen: the nav's
 * `[ FILTERS ]` cell opens the sheet that Discover renders.
 */
interface ChromeValue {
  filtersOpen: boolean;
  setFiltersOpen: (open: boolean) => void;
}

const ChromeContext = createContext<ChromeValue | null>(null);

export function ChromeProvider({ children }: { children: ReactNode }) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const value = useMemo(() => ({ filtersOpen, setFiltersOpen }), [filtersOpen]);
  return <ChromeContext.Provider value={value}>{children}</ChromeContext.Provider>;
}

export function useChrome(): ChromeValue {
  const ctx = useContext(ChromeContext);
  if (!ctx) throw new Error("useChrome must be used inside <ChromeProvider>");
  return ctx;
}

/** The Discover deck: unswiped candidates that pass the filters, best match first. */
export function useDeck() {
  const { candidates, swipes, filters, compat } = useStore();
  return useMemo(() => {
    const swiped = new Set(swipes.map((s) => s.profileId));
    return candidates
      .filter((c) => !swiped.has(c.id) && matchesFilters(c, compat(c.id), filters))
      .sort((a, b) => (compat(b.id)?.score ?? 0) - (compat(a.id)?.score ?? 0));
  }, [candidates, swipes, filters, compat]);
}
