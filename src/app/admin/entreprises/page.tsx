export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { LandingContentEditor } from "@/components/landing-content-editor";
import { PageCopyEditor } from "@/components/page-copy-editor";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";
import { getSiteCopy } from "@/lib/site-copy";

export default async function AdminEntreprisesPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  const landing = isLogged ? await getLandingContent() : null;
  const copy = isLogged ? await getSiteCopy() : null;

  return (
    <AdminPageFrame title="Entreprise" intro="Contenu de la page Entreprise.">
      {landing ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <LandingContentEditor landing={landing} page="entreprise" />
        </section>
      ) : null}
      {copy ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <PageCopyEditor
            copy={copy}
            title="SEO et texte alternatif"
            previewUrl="/entreprise"
            seoKey="entreprise"
            altFields={[{ key: "entreprise", label: "Texte alternatif de l'image" }]}
          />
        </section>
      ) : null}
    </AdminPageFrame>
  );
}
