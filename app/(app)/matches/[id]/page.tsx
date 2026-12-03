import { Screen } from "@/components/layout/Screen";
import { ChatRoute } from "@/components/matches/ChatView";

export default function ChatPage() {
  return (
    <Screen requireProfile variant="pane">
      <ChatRoute />
    </Screen>
  );
}
