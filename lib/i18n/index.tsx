"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Locale } from "../types";
import en, { type Dictionary } from "./en";
import tr from "./tr";

export const DICTIONARIES: Record<Locale, Dictionary> = { en, tr };
const STORAGE_KEY = "meetboxd:locale";

interface I18nValue {
  locale: Locale;
  t: Dictionary;
  setLocale: (l: Locale) => void;
  toggleLocale: () => void;
}

const I18nContext = createContext<I18nValue | null>(null);

function readLocale(): Locale {
  if (typeof window === "undefined") return "en"; // server render: screens that show text are browser-only
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "tr" || stored === "en" ? stored : "en";
  } catch {
    return "en";
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = DICTIONARIES[locale].meta.title;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* storage unavailable — keep in memory */
    }
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      t: DICTIONARIES[locale],
      setLocale,
      toggleLocale: () => setLocale(locale === "en" ? "tr" : "en"),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}

/** Locale-aware relative time ("3m", "2h", "yesterday"). */
export function formatRelative(iso: string, locale: Locale, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return locale === "tr" ? "şimdi" : "now";
  if (min < 60) return locale === "tr" ? `${min} dk` : `${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return locale === "tr" ? `${h} sa` : `${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return locale === "tr" ? "dün" : "yesterday";
  return new Date(iso).toLocaleDateString(locale === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "short" });
}

export function formatClock(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleTimeString(locale === "tr" ? "tr-TR" : "en-GB", { hour: "2-digit", minute: "2-digit" });
}
