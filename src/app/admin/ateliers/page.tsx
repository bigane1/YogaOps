export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { LandingContentEditor } from "@/components/landing-content-editor";
import { PageCopyEditor } from "@/components/page-copy-editor";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";
import { getSiteCopy } from "@/lib/site-copy";

export default async function AdminAteliersPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  const landing = isLogged ? await getLandingContent() : null;
  const copy = isLogged ? await getSiteCopy() : null;

  return (
    <AdminPageFrame title="Ateliers" intro="Contenu de la page Ateliers.">
      {landing ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <LandingContentEditor landing={landing} page="ateliers" />
        </section>
      ) : null}
      {copy ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <PageCopyEditor
            copy={copy}
            title="Libellés et SEO de la page Ateliers"
            previewUrl="/ateliers"
            seoKey="ateliers"
            pageFields={[
              { key: "ateliersHeading", label: "Titre de section" },
              { key: "ateliersCreditsNote", label: "Note sur les cartes de crédits", rows: 2 },
              { key: "ateliersThanks", label: "Message de confirmation" },
              { key: "ateliersError", label: "Message d'erreur" },
              { key: "ateliersFirstNamePlaceholder", label: "Champ prénom" },
              { key: "ateliersEmailPlaceholder", label: "Champ email" },
              { key: "ateliersFullLabel", label: "Libellé Complet" },
              { key: "ateliersSignupSlotLabel", label: "Bouton S'inscrire" },
            ]}
          />
        </section>
      ) : null}
    </AdminPageFrame>
  );
}
