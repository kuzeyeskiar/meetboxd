import type { ReactNode } from "react";
import { AppFrame } from "@/components/layout/AppFrame";

/** Discover, Matches and Profile share the app frame (side rail on desktop, tab bar on mobile). */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppFrame>{children}</AppFrame>;
}
