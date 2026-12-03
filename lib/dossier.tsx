"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Film } from "./types";

/**
 * One dossier sheet for the whole app. Any poster opens a Film Dossier, any
 * director an Auteur Dossier, any person their full dossier; inside the sheet
 * they stack (`[ ← BACK ]` walks back down), so you can go film → who loves it
 * → their dossier → one of their films without losing your place.
 */
export type DossierEntry = { kind: "film"; film: Film } | { kind: "auteur"; name: string } | { kind: "person"; id: string };

interface DossierValue {
  stack: DossierEntry[];
  open: boolean;
  openFilm: (film: Film) => void;
  openAuteur: (name: string) => void;
  openPerson: (id: string) => void;
  back: () => void;
  close: () => void;
}

const DossierContext = createContext<DossierValue | null>(null);

const same = (a: DossierEntry, b: DossierEntry) =>
  a.kind === b.kind && (a.kind === "film" ? a.film.id === (b as typeof a).film.id : a.kind === "auteur" ? a.name === (b as typeof a).name : a.id === (b as typeof a).id);

export function DossierStateProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<DossierEntry[]>([]);
  const push = useCallback((e: DossierEntry) => setStack((s) => (s.length && same(s[s.length - 1]!, e) ? s : [...s, e].slice(-12))), []);
  const openFilm = useCallback((film: Film) => push({ kind: "film", film }), [push]);
  const openAuteur = useCallback((name: string) => name && push({ kind: "auteur", name }), [push]);
  const openPerson = useCallback((id: string) => push({ kind: "person", id }), [push]);
  const back = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const close = useCallback(() => setStack([]), []);
  const value = useMemo(() => ({ stack, open: stack.length > 0, openFilm, openAuteur, openPerson, back, close }), [stack, openFilm, openAuteur, openPerson, back, close]);
  return <DossierContext.Provider value={value}>{children}</DossierContext.Provider>;
}

export function useDossier(): DossierValue {
  const ctx = useContext(DossierContext);
  if (!ctx) throw new Error("useDossier must be used inside <DossierStateProvider>");
  return ctx;
}
