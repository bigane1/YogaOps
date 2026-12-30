export const dynamic = "force-dynamic";

import { LegalPage } from "@/components/legal-page";
import { getLandingContent } from "@/lib/landing-content";
import { pageMetadata } from "@/lib/page-seo";
import { getSiteCopy } from "@/lib/site-copy";

export async function generateMetadata() {
  return pageMetadata("mentions");
}

export default async function MentionsLegalesPage() {
  const [landing, copy] = await Promise.all([getLandingContent(), getSiteCopy()]);
  return <LegalPage title={copy.legal.mentionsTitle} content={landing.legalNoticeContent} />;
}
