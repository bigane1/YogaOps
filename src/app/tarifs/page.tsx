export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { SiteNav } from "@/components/site-nav";
import { TarifsContent } from "@/components/tarifs-content";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";
import { formatPriceEur, getDiscoveryPriceEur, getOffers } from "@/lib/offers";
import { getSellablePacks } from "@/lib/credit-packs";
import {
  COLLECTIVE_CANCEL_HOURS,
  INDIVIDUAL_CANCEL_HOURS,
  UNIT_CREDIT_VALIDITY_MONTHS,
  WITHDRAWAL_DAYS,
} from "@/lib/booking-policy";
import { fillTarifsCopy, getTarifsCopy } from "@/lib/tarifs-copy";

export const metadata: Metadata = {
  title: "Tarifs et conditions | YogaOps",
  description:
    "Prix des séances à l'unité et cartes de crédits YogaOps (collectif et individuel).",
};

export default async function TarifsPage() {
  await ensureSeedData();
  const [offers, packs, discoveryPriceEur, savedCopy, landing] = await Promise.all([
    getOffers(),
    getSellablePacks(),
    getDiscoveryPriceEur(),
    getTarifsCopy(),
    getLandingContent(),
  ]);
  const email = landing.footerEmail.replace(/^Email:\s*/i, "");
  const copy = fillTarifsCopy(savedCopy, {
    discoveryPrice: formatPriceEur(discoveryPriceEur),
    collectiveCancelHours: COLLECTIVE_CANCEL_HOURS,
    individualCancelHours: INDIVIDUAL_CANCEL_HOURS,
    unitCreditMonths: UNIT_CREDIT_VALIDITY_MONTHS,
    withdrawalDays: WITHDRAWAL_DAYS,
    email,
  });

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-3xl px-6 py-10">
        <h1 className="text-3xl font-semibold tracking-tight" style={{ color: "var(--brand)" }}>
          {copy.pageTitle}
        </h1>
        <div className="mt-4">
          <TarifsContent
            offers={offers}
            packs={packs}
            discoveryPriceEur={discoveryPriceEur}
            copy={copy}
            email={email}
          />
        </div>
      </main>
    </div>
  );
}
