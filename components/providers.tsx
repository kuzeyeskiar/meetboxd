"use client";

import { MotionConfig } from "framer-motion";
import { use, type ReactNode } from "react";
import { browser } from "react-dom";
import { I18nProvider } from "@/lib/i18n";
import { StoreProvider } from "@/lib/store";
import { AppShell } from "./layout/AppShell";

/**
 * Everything below reads localStorage (profile, swipes, locale), so the app
 * renders in the browser only; the server ships the deterministic <Splash />.
 */
export function ClientRoot({ children }: { children: ReactNode }) {
  use(browser("Meetboxd keeps your profile, matches and language in localStorage."));
  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider>
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
