export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { HomepageSection } from "@/components/homepage-sections";
import { SiteNav } from "@/components/site-nav";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";

type Props = {
  searchParams: Promise<{ contact?: string }>;
};

export const metadata: Metadata = {
  title: "Contact | YogaOps",
  description:
    "Une question sur les séances, les ateliers ou le yoga en entreprise ? Écrivez à YogaOps.",
};

export default async function ContactPage({ searchParams }: Props) {
  const params = await searchParams;
  await ensureSeedData();
  const landing = await getLandingContent();

  return (
    <div className="page-shell">
      <SiteNav />
      <main>
        <HomepageSection
          id="contact"
          props={{
            landing,
            contactStatus: params.contact,
            heroBannerSrc: "",
            collectiveOfferSrc: "",
            techWomenOfferSrc: "",
            individualOfferSrc: "",
            bioParagraphs: [],
            contactEmail: landing.footerEmail.replace(/^Email:\s*/i, ""),
          }}
        />
      </main>
    </div>
  );
}
