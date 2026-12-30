export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { LandingContentEditor } from "@/components/landing-content-editor";
import { PageCopyEditor } from "@/components/page-copy-editor";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";
import { getSiteCopy } from "@/lib/site-copy";

export default async function AdminAccueilPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  const landing = isLogged ? await getLandingContent() : null;
  const copy = isLogged ? await getSiteCopy() : null;

  return (
    <AdminPageFrame
      title="Accueil"
      intro="Textes, photos et contact de la page d'accueil."
    >
      {landing ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <LandingContentEditor landing={landing} page="accueil" />
        </section>
      ) : null}
      {copy ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <PageCopyEditor
            copy={copy}
            title="Libellés, contact, SEO et textes alternatifs"
            previewUrl="/accueil"
            seoKey="accueil"
            pageFields={[
              { key: "heroLabel", label: "Libellé au-dessus du titre" },
              { key: "whyLabel", label: "Libellé Pourquoi" },
              { key: "benefitsLabel", label: "Libellé Bénéfices" },
              { key: "testimonialsLabel", label: "Libellé Témoignages" },
              { key: "aproposLabel", label: "Libellé À propos" },
              { key: "contactLabel", label: "Libellé Communauté" },
              { key: "contactTitle", label: "Titre contact" },
              { key: "contactIntro", label: "Introduction contact", rows: 2 },
              { key: "contactFormHeading", label: "Titre coordonnées" },
              { key: "contactFormTitle", label: "Titre formulaire" },
              { key: "contactSendLabel", label: "Bouton Envoyer" },
              { key: "contactThanks", label: "Message de confirmation" },
              { key: "contactError", label: "Message d'erreur" },
              { key: "contactNamePlaceholder", label: "Champ nom" },
              { key: "contactEmailPlaceholder", label: "Champ email" },
              { key: "contactMessagePlaceholder", label: "Champ message" },
              { key: "socialInstagram", label: "Libellé Instagram" },
              { key: "socialLinkedin", label: "Libellé LinkedIn" },
              { key: "socialFacebook", label: "Libellé Facebook" },
            ]}
            altFields={[
              { key: "hero", label: "Texte alternatif photo principale" },
              { key: "collective", label: "Texte alternatif cours collectif" },
              { key: "techWomen", label: "Texte alternatif cours du vendredi" },
              { key: "individual", label: "Texte alternatif cours individuel" },
              { key: "teacher", label: "Texte alternatif photo de Basma" },
            ]}
          />
        </section>
      ) : null}
    </AdminPageFrame>
  );
}
