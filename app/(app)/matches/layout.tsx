import type { ReactNode } from "react";
import { Screen } from "@/components/layout/Screen";
import { MatchList } from "@/components/matches/MatchList";

/**
 * Desktop: list pane + conversation. Mobile: the index page shows the list and
 * a conversation takes the whole screen. The list pane gates itself, so this
 * layout always renders `{children}`.
 */
export default function MatchesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1">
      <div className="hidden min-h-0 w-[380px] shrink-0 flex-col border-r border-line lg:flex">
        <Screen requireProfile variant="pane">
          <MatchList />
        </Screen>
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
