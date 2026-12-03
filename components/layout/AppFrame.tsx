import { Suspense, type ReactNode } from "react";
import { SideRail, TabBar } from "./AppNav";
import { BrowserOnly } from "./BrowserOnly";

/**
 * Server-rendered frame for the signed-in app. The navigation reads the URL
 * and local state, so each piece suspends on its own (with a same-size
 * placeholder, no layout shift) while `{children}` always renders.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative z-10 flex h-dvh flex-col lg:flex-row">
      <Suspense fallback={<div className="hidden w-64 shrink-0 border-r border-line bg-ink-2/60 lg:block" aria-hidden />}>
        <BrowserOnly>
          <SideRail />
        </BrowserOnly>
      </Suspense>
      <main className="relative flex min-h-0 flex-1 flex-col">{children}</main>
      <Suspense fallback={<div className="h-[calc(4rem+env(safe-area-inset-bottom))] shrink-0 border-t border-line lg:hidden" aria-hidden />}>
        <BrowserOnly>
          <TabBar />
        </BrowserOnly>
      </Suspense>
    </div>
  );
}
