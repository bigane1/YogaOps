export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { ScrollReveal } from "@/components/scroll-reveal";
import { SiteNav } from "@/components/site-nav";
import { TarifsContent } from "@/components/tarifs-content";
import { ensureSeedData } from "@/lib/db";
import { getDiscoveryPriceEur, getOffers } from "@/lib/offers";
import { getSellablePacks } from "@/lib/credit-packs";

export const metadata: Metadata = {
  title: "Tarifs yoga | YogaOps",
  description:
    "Prix des séances à l'unité et cartes de crédits YogaOps (collectif et individuel).",
};

export default async function TarifsPage() {
  await ensureSeedData();
  const [offers, packs, discoveryPriceEur] = await Promise.all([
    getOffers(),
    getSellablePacks(),
    getDiscoveryPriceEur(),
  ]);

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-3xl px-6 py-10">
        <ScrollReveal onceKey="tarifs-titre">
          <h1 className="text-3xl font-semibold tracking-tight" style={{ color: "var(--brand)" }}>
            Tarifs
          </h1>
        </ScrollReveal>
        <div className="mt-4">
          <TarifsContent offers={offers} packs={packs} discoveryPriceEur={discoveryPriceEur} />
        </div>
      </main>
    </div>
  );
}
