export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { HomepageSection } from "@/components/homepage-sections";
import { SiteNav } from "@/components/site-nav";
import { splitBioParagraphs } from "@/components/site-ui";
import { ensureSeedData } from "@/lib/db";
import { ACCUEIL_SECTION_ORDER } from "@/lib/homepage-sections-config";
import { getOffers } from "@/lib/offers";
import {
  getLandingContent,
  resolveHeroBannerImageUrl,
  withImageCacheBust,
} from "@/lib/landing-content";

export const metadata: Metadata = {
  title: "La pause qui vous fait souffler | YogaOps",
  description:
    "Des séances de mouvement, de respiration et de relâchement pour les femmes derrière un écran, avec un espace pensé pour celles de la tech.",
};

export default async function AccueilPage() {
  await ensureSeedData();
  const landing = await getLandingContent();

  const sectionProps = {
    landing,
    heroBannerSrc: withImageCacheBust(
      resolveHeroBannerImageUrl(landing.heroImage1Url, landing.heroImage2Url),
      landing.updatedAt ?? "",
    ),
    collectiveOfferSrc: withImageCacheBust(
      landing.collectiveOfferImageUrl,
      landing.updatedAt ?? "",
    ),
    techWomenOfferSrc: withImageCacheBust(
      landing.techWomenOfferImageUrl,
      landing.updatedAt ?? "",
    ),
    individualOfferSrc: withImageCacheBust(
      landing.individualOfferImageUrl,
      landing.updatedAt ?? "",
    ),
    bioParagraphs: splitBioParagraphs(landing.teacherBioText),
    contactEmail: landing.footerEmail.replace(/^Email:\s*/i, ""),
    offers: await getOffers(landing),
    reveal: true,
  };

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="home-flow home-reveal">
        {ACCUEIL_SECTION_ORDER.map((sectionId) => (
          <HomepageSection key={sectionId} id={sectionId} props={sectionProps} />
        ))}
      </main>
    </div>
  );
}
