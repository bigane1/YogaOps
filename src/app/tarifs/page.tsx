export const dynamic = "force-dynamic";

import { SiteNav } from "@/components/site-nav";
import { TarifsContent } from "@/components/tarifs-content";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";
import { getDiscoveryPriceEur, getOffers } from "@/lib/offers";
import { getSellablePacks } from "@/lib/credit-packs";
import { pageMetadata } from "@/lib/page-seo";
import { getSiteCopy } from "@/lib/site-copy";

export async function generateMetadata() {
  return pageMetadata("tarifs");
}

export default async function TarifsPage() {
  await ensureSeedData();
  const [offers, packs, discoveryPriceEur, copy, landing] = await Promise.all([
    getOffers(),
    getSellablePacks(),
    getDiscoveryPriceEur(),
    getSiteCopy(),
    getLandingContent(),
  ]);

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-3xl px-6 py-10">
        <h1 className="text-3xl font-semibold tracking-tight" style={{ color: "var(--brand)" }}>
          {copy.tarifs.pageTitle}
        </h1>
        <div className="mt-4">
          <TarifsContent
            offers={offers}
            packs={packs}
            discoveryPriceEur={discoveryPriceEur}
            copy={copy.tarifs}
            email={landing.footerEmail.replace(/^Email:\s*/i, "")}
          />
        </div>
      </main>
    </div>
  );
}
