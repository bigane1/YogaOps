export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { LandingContentEditor } from "@/components/landing-content-editor";
import { PageCopyEditor } from "@/components/page-copy-editor";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";
import { getSiteCopy } from "@/lib/site-copy";

export default async function AdminAProposPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  const landing = isLogged ? await getLandingContent() : null;
  const copy = isLogged ? await getSiteCopy() : null;

  return (
    <AdminPageFrame title="À propos de moi" intro="Photo et texte de présentation de la page À propos.">
      {landing ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <LandingContentEditor landing={landing} page="a-propos" />
        </section>
      ) : null}
      {copy ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <PageCopyEditor
            copy={copy}
            title="Libellé, SEO et texte alternatif"
            previewUrl="/a-propos-de-moi"
            seoKey="apropos"
            pageFields={[{ key: "aproposLabel", label: "Libellé À propos" }]}
            altFields={[{ key: "teacher", label: "Texte alternatif de la photo" }]}
          />
        </section>
      ) : null}
    </AdminPageFrame>
  );
}
