import type { ReactNode } from "react";
import { MatchesLayout } from "@/components/matches/MatchesLayout";

export default function Layout({ children }: { children: ReactNode }) {
  return <MatchesLayout>{children}</MatchesLayout>;
}
