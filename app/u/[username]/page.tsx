import { Screen } from "@/components/layout/Screen";
import { PublicDossierRoute } from "@/components/public/PublicDossier";

/** `/u/<username>`: a read-only Cinephile Taste Dossier. The username is read on the client, so the segment stays static. */
export default function PublicDossierPage() {
  return (
    <Screen>
      <PublicDossierRoute />
    </Screen>
  );
}
