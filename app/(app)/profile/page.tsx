import { Screen } from "@/components/layout/Screen";
import { ProfileView } from "@/components/profile/ProfileView";

export default function ProfilePage() {
  return (
    <Screen requireProfile variant="pane">
      <ProfileView />
    </Screen>
  );
}
