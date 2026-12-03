import { DiscoverView } from "@/components/discover/DiscoverView";
import { Screen } from "@/components/layout/Screen";

export default function DiscoverPage() {
  return (
    <Screen requireProfile variant="pane">
      <DiscoverView />
    </Screen>
  );
}
