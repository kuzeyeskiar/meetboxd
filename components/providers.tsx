"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n";
import { StoreProvider } from "@/lib/store";

/**
 * App-wide state. Safe to render on the server: nothing here touches
 * localStorage during render (the store loads in an effect, the locale reader
 * is guarded), so the root layout can always render its children and every
 * route segment stays prerenderable and validatable.
 *
 * Screens that need browser-only data gate themselves with <Screen>.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", duration: 0.45, bounce: 0 }}>
      <I18nProvider>
        <StoreProvider>{children}</StoreProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
