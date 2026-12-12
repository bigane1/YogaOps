// Page dynamique : le texte modifié dans l'admin s'affiche immédiatement.
export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getLandingContent } from "@/lib/landing-content";

export const metadata: Metadata = {
  title: "Conditions Générales de Vente - YogaOps",
  description: "Conditions générales de vente des séances de yoga YogaOps.",
};

export default async function CgvPage() {
  const landing = await getLandingContent();
  return <LegalPage title="Conditions Générales de Vente" content={landing.cgvContent} />;
}
