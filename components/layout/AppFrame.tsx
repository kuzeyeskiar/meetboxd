import { Suspense, type ReactNode } from "react";
import { TabBar, TopNav } from "./AppNav";
import { BrowserOnly } from "./BrowserOnly";

/**
 * Server-rendered frame for the signed-in app. The navigation reads the URL
 * and local state, so each bar suspends on its own (with a same-size
 * placeholder, no layout shift) while `{children}` always renders.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex h-dvh flex-col">
      <Suspense fallback={<div className="h-14 shrink-0 border-b border-line lg:h-[72px]" aria-hidden />}>
        <BrowserOnly>
          <TopNav />
        </BrowserOnly>
      </Suspense>
      <main className="relative flex min-h-0 flex-1 flex-col">{children}</main>
      <Suspense fallback={<div className="h-[calc(3.5rem+env(safe-area-inset-bottom))] shrink-0 border-t border-line lg:hidden" aria-hidden />}>
        <BrowserOnly>
          <TabBar />
        </BrowserOnly>
      </Suspense>
    </div>
  );
}
