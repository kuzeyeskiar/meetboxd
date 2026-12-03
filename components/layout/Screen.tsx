import { Suspense, type ReactNode } from "react";
import { BrowserOnly, StoreGate } from "./BrowserOnly";
import { PaneFallback, Splash } from "./Splash";

/**
 * Boundary for a browser-only screen. Lives inside the page (or the pane) that
 * needs it, so the static shell is the fallback and the segment itself always
 * renders: no shared layout ever drops `{children}`.
 */
export function Screen({
  children,
  requireProfile = false,
  variant = "page",
}: {
  children: ReactNode;
  requireProfile?: boolean;
  /** `page` = full-viewport splash, `pane` = quiet placeholder inside the app frame. */
  variant?: "page" | "pane";
}) {
  const fallback = variant === "page" ? <Splash /> : <PaneFallback />;
  return (
    <Suspense fallback={fallback}>
      <BrowserOnly>
        <StoreGate fallback={fallback} requireProfile={requireProfile}>
          {children}
        </StoreGate>
      </BrowserOnly>
    </Suspense>
  );
}
