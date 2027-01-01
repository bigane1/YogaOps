export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { TarifsEditor } from "@/components/tarifs-editor";
import {
  COLLECTIVE_CANCEL_HOURS,
  INDIVIDUAL_CANCEL_HOURS,
  UNIT_CREDIT_VALIDITY_MONTHS,
  WITHDRAWAL_DAYS,
} from "@/lib/booking-policy";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";
import { formatPriceEur, getDiscoveryPriceEur } from "@/lib/offers";
import { fillTarifsCopy, getTarifsCopy } from "@/lib/tarifs-copy";

export default async function AdminTarifsPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  let copy = null;
  if (isLogged) {
    const [saved, landing, discoveryPriceEur] = await Promise.all([
      getTarifsCopy(),
      getLandingContent(),
      getDiscoveryPriceEur(),
    ]);
    copy = fillTarifsCopy(saved, {
      discoveryPrice: formatPriceEur(discoveryPriceEur),
      collectiveCancelHours: COLLECTIVE_CANCEL_HOURS,
      individualCancelHours: INDIVIDUAL_CANCEL_HOURS,
      unitCreditMonths: UNIT_CREDIT_VALIDITY_MONTHS,
      withdrawalDays: WITHDRAWAL_DAYS,
      email: landing.footerEmail.replace(/^Email:\s*/i, ""),
    });
  }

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
