export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { TarifsEditor } from "@/components/tarifs-editor";
import { ensureSeedData } from "@/lib/db";
import { getSiteCopy } from "@/lib/site-copy";

export default async function AdminTarifsPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  const copy = isLogged ? await getSiteCopy() : null;

  return (
    <AdminPageFrame
      title="Tarifs et conditions"
      intro="Textes de la page Tarifs et conditions. Les prix, durées et validités viennent des cours et des cartes."
    >
      {copy ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <TarifsEditor copy={copy} />
        </section>
      ) : null}
    </AdminPageFrame>
  );
}
