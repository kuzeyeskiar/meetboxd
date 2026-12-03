import { Screen } from "@/components/layout/Screen";
import { MatchesIndex } from "@/components/matches/MatchList";

export default function MatchesPage() {
  return (
    <Screen requireProfile variant="pane">
      <MatchesIndex />
    </Screen>
  );
}
