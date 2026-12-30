export const dynamic = "force-dynamic";

import { HomepageSection } from "@/components/homepage-sections";
import { SiteNav } from "@/components/site-nav";
import { splitBioParagraphs } from "@/components/site-ui";
import { ensureSeedData } from "@/lib/db";
import { APROPOS_SECTION_ORDER } from "@/lib/homepage-sections-config";
import {
  getLandingContent,
  resolveHeroBannerImageUrl,
  withImageCacheBust,
} from "@/lib/landing-content";
import { pageMetadata } from "@/lib/page-seo";

export async function generateMetadata() {
  return pageMetadata("apropos");
}

export default async function AProposDeMoiPage() {
  await ensureSeedData();
  const landing = await getLandingContent();

  const localBusinessSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "YogaOps",
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://yogaops.fr",
    image: [landing.heroImage1Url],
    telephone: landing.footerPhone,
    email: landing.footerEmail.replace(/^Email:\s*/i, ""),
    address: landing.footerAddress.replace(/^Adresse:\s*/i, ""),
    description: landing.heroIntro,
    sameAs: [landing.facebookUrl, landing.instagramUrl, landing.linkedinUrl],
  };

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
  };

  return (
    <div className="page-shell">
      <SiteNav />
      <main>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
        />

        {APROPOS_SECTION_ORDER.map((sectionId) => (
          <HomepageSection key={sectionId} id={sectionId} props={sectionProps} />
        ))}
      </main>
    </div>
  );
}
