// Page dynamique : le texte modifié dans l'admin s'affiche immédiatement.
export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getLandingContent } from "@/lib/landing-content";

export const metadata: Metadata = {
  title: "Politique de confidentialité - YogaOps",
  description: "Politique de confidentialité et gestion des données personnelles de YogaOps.",
};

export default async function PrivacyPage() {
  const landing = await getLandingContent();
  return <LegalPage title="Politique de confidentialité" content={landing.privacyContent} />;
}
