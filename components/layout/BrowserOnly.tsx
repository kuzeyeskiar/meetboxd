"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, type ReactNode } from "react";
import { browser } from "react-dom";
import { useStore } from "@/lib/store";

/**
 * Renders its children in the browser only. During prerendering it suspends,
 * so the nearest <Suspense> fallback becomes part of the static shell.
 * Always place it *inside* the segment that needs it (never in a shared
 * layout above `{children}`), so Next.js can still render and validate pages.
 */
export function BrowserOnly({ children }: { children: ReactNode }) {
  use(browser("Meetboxd keeps your profile, matches and language in localStorage."));
  return children;
}

/** Waits for the local store, and sends visitors without a profile to onboarding. */
export function StoreGate({ children, fallback, requireProfile = false }: { children: ReactNode; fallback: ReactNode; requireProfile?: boolean }) {
  const { ready, profile } = useStore();
  const router = useRouter();
  const missing = ready && requireProfile && !profile;
  useEffect(() => {
    if (missing) router.replace("/onboarding");
  }, [missing, router]);
  if (!ready || missing) return fallback;
  return children;
}
