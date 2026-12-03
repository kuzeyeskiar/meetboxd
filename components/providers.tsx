"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { ChromeProvider } from "@/lib/chrome";
import { DossierStateProvider } from "@/lib/dossier";
import { I18nProvider } from "@/lib/i18n";
import { StoreProvider } from "@/lib/store";
import { DossierHost } from "./dossier/DossierHost";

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
    <MotionConfig reducedMotion="user" transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
      <I18nProvider>
        <StoreProvider>
          <ChromeProvider>
            <DossierStateProvider>
              {children}
              <DossierHost />
            </DossierStateProvider>
          </ChromeProvider>
        </StoreProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
