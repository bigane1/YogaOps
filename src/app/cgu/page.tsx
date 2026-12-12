// Page dynamique : le texte modifié dans l'admin s'affiche immédiatement.
export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getLandingContent } from "@/lib/landing-content";

export const metadata: Metadata = {
  title: "Conditions Générales d'Utilisation - YogaOps",
  description: "Conditions générales d'utilisation du site YogaOps.",
};

export default async function CguPage() {
  const landing = await getLandingContent();
  return <LegalPage title="Conditions Générales d’Utilisation" content={landing.cguContent} />;
}
