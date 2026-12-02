"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MatchList } from "./MatchList";

/** Two panes on desktop (list + conversation); one at a time on mobile. */
export function MatchesLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inChat = pathname !== "/matches";
  return (
    <div className="flex min-h-0 flex-1">
      <div className={cn("min-h-0 w-full flex-col border-line lg:flex lg:w-[380px] lg:shrink-0 lg:border-r", inChat ? "hidden" : "flex")}>
        <MatchList />
      </div>
      <div className={cn("min-h-0 min-w-0 flex-1 flex-col lg:flex", inChat ? "flex" : "hidden")}>{children}</div>
    </div>
  );
}
