"use client";

import { ImageUpload } from "@/components/image-upload";
import { LandingBlockForm } from "@/components/landing-block-form";
import type { LandingContent } from "@/lib/landing-content";

const fieldMd = "brand-field rounded-md px-3 py-2 text-sm";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-medium text-[var(--brand)]">{children}</p>;
}

function BlockHeading({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{children}</p>
  );
}

export type ContentEditorPage =
  | "accueil"
  | "a-propos"
  | "reserver"
  | "entreprise"
  | "ateliers"
  | "legal";

type LandingContentEditorProps = {
  landing: LandingContent;
  page: ContentEditorPage;
};

export function LandingContentEditor({ landing, page }: LandingContentEditorProps) {
  return (
    <div key={landing.updatedAt ?? ""}>
      {page !== "reserver" && page !== "legal" ? (
        <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--beige)]/50 p-4 text-sm text-[var(--muted)]">
          <p className="font-medium text-[var(--foreground)]">Chaque section a son bouton d&apos;enregistrement</p>
          <p className="mt-2">
            1. Choisissez la photo et attendez la miniature. 2. Cliquez « Enregistrer ce bloc » dans la
            même section.
          </p>
        </div>
      ) : null}

      {page === "accueil" ? <AccueilBlocks landing={landing} /> : null}
      {page === "a-propos" ? <AProposBlocks landing={landing} /> : null}
      {page === "reserver" ? <ReserverBlocks landing={landing} /> : null}
      {page === "entreprise" ? <EntrepriseBlocks landing={landing} /> : null}
      {page === "ateliers" ? <AteliersBlocks landing={landing} /> : null}
      {page === "legal" ? <LegalBlocks landing={landing} /> : null}
    </div>
  );
}

function AccueilBlocks({ landing }: { landing: LandingContent }) {
  return (
    <>

      <LandingBlockForm blockId="hero" title="Hero (bandeau d'accueil)" className="mt-6 grid gap-3">
        <BlockHeading>Hero (bandeau d&apos;accueil)</BlockHeading>
        <FieldLabel>Titre principal</FieldLabel>
        <input name="heroTitle" defaultValue={landing.heroTitle} className={fieldMd} />
        <FieldLabel>Sous-titre (parenthèse…)</FieldLabel>
        <input name="heroSubtitle" defaultValue={landing.heroSubtitle} className={fieldMd} />
        <FieldLabel>Texte d&apos;introduction</FieldLabel>
        <textarea name="heroIntro" defaultValue={landing.heroIntro} rows={3} className={fieldMd} />
        <FieldLabel>Texte sous le bouton (1 ligne = 1 phrase)</FieldLabel>
        <textarea
          name="firstSessionOffer"
          defaultValue={landing.firstSessionOffer}
          rows={2}
          className={fieldMd}
        />
        <FieldLabel>Libelle du bouton principal</FieldLabel>
        <input name="finalCtaButtonLabel" defaultValue={landing.finalCtaButtonLabel} className={fieldMd} />
        <ImageUpload
          key={`hero-1-${landing.heroImage1Url}`}
          name="heroImage1Url"
          label="Photo principale (grande image hero)"
          homepageHint="Page d'accueil : grande photo a droite du titre principal"
          currentUrl={landing.heroImage1Url}
          className={fieldMd}
        />
        <ImageUpload
          key={`hero-2-${landing.heroImage2Url}`}
          name="heroImage2Url"
          label="Photo secondaire hero"
          homepageHint="Bandeau d'accueil : affichée si la photo principale est encore l'image par defaut. Sinon section À propos."
          currentUrl={landing.heroImage2Url}
          className={fieldMd}
        />
      </LandingBlockForm>

      <HomeSectionsBlocks landing={landing} />

      <FooterBlock landing={landing} />
    </>
  );
}

function AProposBlocks({ landing }: { landing: LandingContent }) {
  return (
    <>
      <TeacherBioBlock landing={landing} />
    </>
  );
}

/** Sections affichées sous le hero sur la page d'accueil (cours du vendredi, offres, bénéfices…). */
function HomeSectionsBlocks({ landing }: { landing: LandingContent }) {
  return (
    <>
      <LandingBlockForm blockId="offerImages" title="Images offres yoga" className="mt-8 grid gap-3">
        <BlockHeading>Images offres yoga</BlockHeading>
        <ImageUpload
          key={`collective-${landing.collectiveOfferImageUrl}`}
          name="collectiveOfferImageUrl"
          label="Image cours collectif (en ligne)"
          homepageHint="Accueil + /reserver-une-seance : carte Collectif"
          currentUrl={landing.collectiveOfferImageUrl}
          className={fieldMd}
        />
        <ImageUpload
          key={`individual-${landing.individualOfferImageUrl}`}
          name="individualOfferImageUrl"
          label="Image cours individuel (visio / téléphone)"
          homepageHint="Accueil + /reserver-une-seance : carte Individuel"
          currentUrl={landing.individualOfferImageUrl}
          className={fieldMd}
        />
        <ImageUpload
          key={`tech-women-offer-${landing.techWomenOfferImageUrl}`}
          name="techWomenOfferImageUrl"
          label="Image cours collectif du vendredi"
          homepageHint="Accueil + /reserver-une-seance : carte du cours du vendredi"
          currentUrl={landing.techWomenOfferImageUrl}
          className={fieldMd}
        />
      </LandingBlockForm>

      <LandingBlockForm blockId="techWomen" title="Femmes de la tech" className="mt-8 grid gap-3">
        <BlockHeading>Femmes de la tech</BlockHeading>
        <FieldLabel>Libelle de section</FieldLabel>
        <input name="techWomenLabel" defaultValue={landing.techWomenLabel} className={fieldMd} />
        <FieldLabel>Titre</FieldLabel>
        <input name="techWomenTitle" defaultValue={landing.techWomenTitle} className={fieldMd} />
        <FieldLabel>Paragraphes (1 ligne = 1 paragraphe)</FieldLabel>
        <textarea
          name="techWomenParagraphs"
          defaultValue={landing.techWomenParagraphs.join("\n")}
          rows={4}
          className={fieldMd}
        />
        <FieldLabel>Libelle du bouton</FieldLabel>
        <input name="techWomenCtaLabel" defaultValue={landing.techWomenCtaLabel} className={fieldMd} />
      </LandingBlockForm>

      <LandingBlockForm blockId="offers" title="Offres / formats" className="mt-8 grid gap-3">
        <BlockHeading>Offres / formats</BlockHeading>
        <FieldLabel>Titre de section</FieldLabel>
        <input name="formatTitle" defaultValue={landing.formatTitle} className={fieldMd} />
        <FieldLabel>Texte sous le titre (optionnel)</FieldLabel>
        <textarea name="formatText" defaultValue={landing.formatText} rows={2} className={fieldMd} />
        <p className="text-sm text-[var(--muted)]">
          Les trois cours (nom, public, horaires, durée, places, prix) se modifient dans{" "}
          <a href="/admin/reserver" className="underline underline-offset-2">
            Réserver une séance
          </a>
          . Ils sont repris ici automatiquement.
        </p>
      </LandingBlockForm>

      <WhyBlock landing={landing} />

      <LandingBlockForm blockId="benefits" title="Bénéfices" className="mt-8 grid gap-3">
        <BlockHeading>Bénéfices</BlockHeading>
        <FieldLabel>Titre section bénéfices</FieldLabel>
        <input name="practicalInfoTitle" defaultValue={landing.practicalInfoTitle} className={fieldMd} />
        <FieldLabel>Liste des bénéfices (1 ligne = 1 point)</FieldLabel>
        <textarea
          name="practicalInfoItems"
          defaultValue={landing.practicalInfoItems.join("\n")}
          rows={5}
          className={fieldMd}
        />
      </LandingBlockForm>

      <LandingBlockForm blockId="testimonials" title="Témoignages" className="mt-8 grid gap-3">
        <BlockHeading>Témoignages</BlockHeading>
        <FieldLabel>Titre témoignages</FieldLabel>
        <input name="socialProofTitle" defaultValue={landing.socialProofTitle} className={fieldMd} />
        <FieldLabel>Citations (1 ligne = 1 témoignage)</FieldLabel>
        <textarea
          name="socialProofItems"
          defaultValue={landing.socialProofItems.join("\n")}
          rows={4}
          className={fieldMd}
        />
      </LandingBlockForm>

      <CtaBlock landing={landing} />
    </>
  );
}

function ReserverBlocks({ landing }: { landing: LandingContent }) {
  return (
    <>
      <LandingBlockForm blockId="reserver" title="Page Réserver" className="mt-6 grid gap-3">
        <BlockHeading>Page Réserver (/reserver-une-seance)</BlockHeading>
        <p className="text-xs text-[var(--muted)]">
          Jours visibles dans le calendrier par type de cours (1 ligne = 1 jour : lundi, mardi, mercredi…).
          Laissez vide pour n&apos;afficher que les jours avec un créneau publie dans « Cours &amp; créneaux ».
          Les jours avec créneau restent toujours visibles, même hors de cette liste.
        </p>
        <FieldLabel>Séances collectives — jours affiches</FieldLabel>
        <textarea
          name="reserverCollectiveWeekdays"
          defaultValue={landing.reserverCollectiveWeekdays.join("\n")}
          rows={4}
          className={fieldMd}
        />
        <FieldLabel>Cours collectif du vendredi — jours affichés</FieldLabel>
        <textarea
          name="reserverTechWomenWeekdays"
          defaultValue={landing.reserverTechWomenWeekdays.join("\n")}
          rows={3}
          className={fieldMd}
        />
        <FieldLabel>Accompagnement individuel — jours affiches</FieldLabel>
        <textarea
          name="reserverIndividualWeekdays"
          defaultValue={landing.reserverIndividualWeekdays.join("\n")}
          rows={4}
          className={fieldMd}
        />
        <FieldLabel>Mot-clé pour reconnaître le cours du vendredi (dans le titre)</FieldLabel>
        <input
          name="reserverTechWomenMatch"
          defaultValue={landing.reserverTechWomenMatch}
          className={fieldMd}
        />
      </LandingBlockForm>

      <LandingBlockForm blockId="extraOffer" title="4e bloc (optionnel)" className="mt-8 grid gap-3">
        <BlockHeading>4e bloc de la page Réserver (optionnel)</BlockHeading>
        <p className="text-xs text-[var(--muted)]">
          Ce bloc n&apos;apparaît sur la page Réserver que s&apos;il est rempli. Laissez tous les
          champs vides pour le masquer.
        </p>
        <FieldLabel>Titre</FieldLabel>
        <input name="extraOfferTitle" defaultValue={landing.extraOfferTitle} className={fieldMd} />
        <FieldLabel>Description</FieldLabel>
        <textarea
          name="extraOfferDescription"
          defaultValue={landing.extraOfferDescription}
          rows={3}
          className={fieldMd}
        />
        <FieldLabel>Prix (ex. 25 €)</FieldLabel>
        <input name="extraOfferPrice" defaultValue={landing.extraOfferPrice} className={fieldMd} />
        <FieldLabel>Texte du bouton</FieldLabel>
        <input
          name="extraOfferButtonLabel"
          defaultValue={landing.extraOfferButtonLabel}
          className={fieldMd}
        />
        <FieldLabel>Lien du bouton (ex. /contact ou https://…)</FieldLabel>
        <input name="extraOfferButtonUrl" defaultValue={landing.extraOfferButtonUrl} className={fieldMd} />
      </LandingBlockForm>
    </>
  );
}

function EntrepriseBlocks({ landing }: { landing: LandingContent }) {
  return (
    <>
      <LandingBlockForm blockId="entreprises" title="Page Entreprises" className="mt-8 grid gap-3">
        <BlockHeading>Page Entreprises (/entreprise)</BlockHeading>
        <FieldLabel>Titre principal</FieldLabel>
        <input name="entreprisesHeroTitle" defaultValue={landing.entreprisesHeroTitle} className={fieldMd} />
        <FieldLabel>Texte d&apos;introduction</FieldLabel>
        <textarea
          name="entreprisesHeroText"
          defaultValue={landing.entreprisesHeroText}
          rows={3}
          className={fieldMd}
        />
        <FieldLabel>Titre « Pourquoi »</FieldLabel>
        <input name="entreprisesWhyTitle" defaultValue={landing.entreprisesWhyTitle} className={fieldMd} />
        <FieldLabel>Points « Pourquoi » (1 ligne = 1 point)</FieldLabel>
        <textarea
          name="entreprisesWhyItems"
          defaultValue={landing.entreprisesWhyItems.join("\n")}
          rows={5}
          className={fieldMd}
        />
        <FieldLabel>Titre « Comment ca fonctionne »</FieldLabel>
        <input name="entreprisesHowTitle" defaultValue={landing.entreprisesHowTitle} className={fieldMd} />
        <FieldLabel>Points « Comment » (1 ligne = 1 point)</FieldLabel>
        <textarea
          name="entreprisesHowItems"
          defaultValue={landing.entreprisesHowItems.join("\n")}
          rows={4}
          className={fieldMd}
        />
        <FieldLabel>Libelle du bouton CTA</FieldLabel>
        <input name="entreprisesCtaLabel" defaultValue={landing.entreprisesCtaLabel} className={fieldMd} />
        <ImageUpload
          key={`entreprises-${landing.chairYogaImageUrl}`}
          name="chairYogaImageUrl"
          label="Image page Entreprises"
          homepageHint="Page /entreprise : image principale"
          currentUrl={landing.chairYogaImageUrl}
          className={fieldMd}
        />
      </LandingBlockForm>
    </>
  );
}

function AteliersBlocks({ landing }: { landing: LandingContent }) {
  return (
    <>
      <LandingBlockForm blockId="ateliers" title="Page Ateliers" className="mt-8 grid gap-3">
        <BlockHeading>Page Ateliers (/ateliers)</BlockHeading>
        <FieldLabel>Titre principal</FieldLabel>
        <input name="ateliersPageTitle" defaultValue={landing.ateliersPageTitle} className={fieldMd} />
        <FieldLabel>Introduction</FieldLabel>
        <textarea name="ateliersPageIntro" defaultValue={landing.ateliersPageIntro} rows={2} className={fieldMd} />
        <FieldLabel>
          Ateliers (1 ligne = 1 atelier, format : Titre|Description)
        </FieldLabel>
        <textarea name="ateliersWorkshops" defaultValue={landing.ateliersWorkshops} rows={5} className={fieldMd} />
        <FieldLabel>Texte annonce prochaines dates</FieldLabel>
        <textarea
          name="ateliersAnnounceText"
          defaultValue={landing.ateliersAnnounceText}
          rows={2}
          className={fieldMd}
        />
        <FieldLabel>Titre formulaire inscription</FieldLabel>
        <input name="ateliersSignupTitle" defaultValue={landing.ateliersSignupTitle} className={fieldMd} />
        <FieldLabel>Libelle bouton formulaire</FieldLabel>
        <input
          name="ateliersSignupButtonLabel"
          defaultValue={landing.ateliersSignupButtonLabel}
          className={fieldMd}
        />
      </LandingBlockForm>
    </>
  );
}

function TeacherBioBlock({ landing }: { landing: LandingContent }) {
  return (
      <LandingBlockForm blockId="teacherBio" title="Bio du professeur" className="mt-8 grid gap-3">
        <BlockHeading>Bio du professeur</BlockHeading>
        <ImageUpload
          key={`teacher-${landing.teacherPhotoUrl}`}
          name="teacherPhotoUrl"
          label="Photo du professeur"
          homepageHint="Page d'accueil : section « À propos » (prioritaire sur la photo secondaire hero)"
          currentUrl={landing.teacherPhotoUrl}
          shape="circle"
        />
        <FieldLabel>Titre</FieldLabel>
        <input name="teacherBioTitle" defaultValue={landing.teacherBioTitle} className={fieldMd} />
        <FieldLabel>Texte à propos (paragraphes séparés par une ligne vide)</FieldLabel>
        <textarea name="teacherBioText" defaultValue={landing.teacherBioText} rows={5} className={fieldMd} />
      </LandingBlockForm>
  );
}

function CtaBlock({ landing }: { landing: LandingContent }) {
  return (
      <LandingBlockForm blockId="cta" title="Appel à l'action" className="mt-8 grid gap-3">
        <BlockHeading>Appel à l&apos;action</BlockHeading>
        <FieldLabel>Titre CTA</FieldLabel>
        <input name="finalCtaTitle" defaultValue={landing.finalCtaTitle} className={fieldMd} />
        <FieldLabel>Texte sous le titre CTA</FieldLabel>
        <textarea name="finalCtaText" defaultValue={landing.finalCtaText} rows={2} className={fieldMd} />
        <FieldLabel>Libelle du bouton CTA</FieldLabel>
        <input name="finalCtaButtonLabel" defaultValue={landing.finalCtaButtonLabel} className={fieldMd} />
      </LandingBlockForm>
  );
}

function FooterBlock({ landing }: { landing: LandingContent }) {
  return (
      <LandingBlockForm blockId="footer" title="Contact et pied de page" className="mt-8 grid gap-3">
        <BlockHeading>Contact et pied de page</BlockHeading>
        <FieldLabel>Adresse (footer)</FieldLabel>
        <input name="footerAddress" defaultValue={landing.footerAddress} className={fieldMd} />
        <FieldLabel>Téléphone</FieldLabel>
        <input name="footerPhone" defaultValue={landing.footerPhone} className={fieldMd} />
        <FieldLabel>Email</FieldLabel>
        <input name="footerEmail" defaultValue={landing.footerEmail} className={fieldMd} />
        <FieldLabel>URL Facebook</FieldLabel>
        <input name="facebookUrl" defaultValue={landing.facebookUrl} className={fieldMd} />
        <FieldLabel>URL Instagram</FieldLabel>
        <input name="instagramUrl" defaultValue={landing.instagramUrl} className={fieldMd} />
        <FieldLabel>URL TikTok</FieldLabel>
        <input name="tiktokUrl" defaultValue={landing.tiktokUrl} className={fieldMd} />
        <FieldLabel>URL LinkedIn</FieldLabel>
        <input name="linkedinUrl" defaultValue={landing.linkedinUrl} className={fieldMd} />
      </LandingBlockForm>
  );
}

const LEGAL_TEXTS = [
  {
    blockId: "legalCgv",
    title: "Conditions Générales de Vente (CGV)",
    field: "cgvContent",
    url: "/cgv",
  },
  {
    blockId: "legalCgu",
    title: "Conditions Générales d’Utilisation (CGU)",
    field: "cguContent",
    url: "/cgu",
  },
  {
    blockId: "legalMentions",
    title: "Mentions légales",
    field: "legalNoticeContent",
    url: "/mentions-legales",
  },
  {
    blockId: "legalPrivacy",
    title: "Politique de confidentialité",
    field: "privacyContent",
    url: "/politique-de-confidentialite",
  },
] as const;

function LegalBlocks({ landing }: { landing: LandingContent }) {
  return (
    <>
      {LEGAL_TEXTS.map((text) => (
        <LandingBlockForm
          key={text.blockId}
          blockId={text.blockId}
          title={text.title}
          className="mt-8 grid gap-3"
        >
          <BlockHeading>{text.title}</BlockHeading>
          <p className="text-sm text-[var(--muted)]">
            Page publique :{" "}
            <a href={text.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
              {text.url}
            </a>
            . Un retour à la ligne = un retour à la ligne sur la page.
          </p>
          <textarea
            name={text.field}
            defaultValue={landing[text.field]}
            rows={18}
            className={fieldMd}
          />
        </LandingBlockForm>
      ))}
    </>
  );
}

function WhyBlock({ landing }: { landing: LandingContent }) {
  return (
    <LandingBlockForm blockId="why" title="Pourquoi YogaOps" className="mt-8 grid gap-3">
      <BlockHeading>Pourquoi YogaOps</BlockHeading>
      <FieldLabel>Titre section</FieldLabel>
      <input name="whyTitle" defaultValue={landing.whyTitle} className={fieldMd} />
      <FieldLabel>Paragraphes (1 ligne = 1 paragraphe)</FieldLabel>
      <textarea
        name="whyParagraphs"
        defaultValue={landing.whyParagraphs.join("\n")}
        rows={4}
        className={fieldMd}
      />
    </LandingBlockForm>
  );
}
