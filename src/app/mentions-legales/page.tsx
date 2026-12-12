// Page dynamique : le texte modifié dans l'admin s'affiche immédiatement.
export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getLandingContent } from "@/lib/landing-content";

export const metadata: Metadata = {
  title: "Mentions légales - YogaOps",
  description: "Mentions légales du site YogaOps.",
};

export default async function MentionsLegalesPage() {
  const landing = await getLandingContent();
  return <LegalPage title="Mentions légales" content={landing.legalNoticeContent} />;
}
