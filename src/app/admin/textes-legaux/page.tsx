export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { LandingContentEditor } from "@/components/landing-content-editor";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";

export default async function AdminTextesLegauxPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  const landing = isLogged ? await getLandingContent() : null;

  return (
    <AdminPageFrame
      title="Textes légaux"
      intro="CGV, CGU, mentions légales et politique de confidentialité. Chaque texte s'affiche tel quel sur sa page publique."
    >
      {landing ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <LandingContentEditor landing={landing} page="legal" />
        </section>
      ) : null}
    </AdminPageFrame>
  );
}
