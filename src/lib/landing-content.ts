import { prisma } from "@/lib/prisma";
import { fixFrenchAccents } from "@/lib/french-spelling";
import {
  DEFAULT_HOMEPAGE_SECTION_ORDER,
  resolveHomepageSectionOrder,
  type HomepageSectionId,
} from "@/lib/homepage-sections-config";
import { DEFAULT_RESERVER_WEEKDAYS, normalizeLegacyReserverWeekdays } from "@/lib/reserver-config";

export type { HomepageSectionId } from "@/lib/homepage-sections-config";
export {
  DEFAULT_HOMEPAGE_SECTION_ORDER,
  HOMEPAGE_SECTION_IDS,
  HOMEPAGE_SECTION_LABELS,
  resolveHomepageSectionOrder,
} from "@/lib/homepage-sections-config";

const CGV_TEMPLATE = `CGV - Conditions Générales de Vente (Micro-entreprise)

1. Objet
Les présentes Conditions Générales de Vente (CGV) régissent la vente de séances de yoga (individuelles, collectives, en ligne, en présentiel ou en entreprise) et des formules associées proposées par YogaOps.

2. Prestations proposées
Les prestations sont décrites sur le site (format, durée, tarifs). YogaOps se réserve le droit d'adapter le contenu pédagogique des séances selon le niveau et l'état de forme des participantes.

3. Réservation
La réservation d'une séance est effectuée via le site et vaut acceptation pleine et entière des présentes CGV.

4. Tarifs et paiement
Les prix sont indiques en euros. Le paiement peut être réalisé selon les moyens proposes sur le site (paiement en ligne ou sur place selon le cas).

5. Annulation et report
Toute demande d'annulation ou de report doit être transmise dès que possible.
Sauf mention contraire dans une offre spécifique:
- annulation plus de 24h avant: report possible selon disponibilités;
- annulation moins de 24h avant ou absence: séance due.
En cas d'annulation par YogaOps, une nouvelle date est proposée ou un remboursement est effectue selon la situation.

6. Conditions de participation
Chaque participante confirme être apte à la pratique d'une activité physique douce.
En cas de pathologie, grossesse, blessure ou doute, il est recommande de demander l'avis d'un professionnel de santé avant la séance.

7. Responsabilité
YogaOps met en œuvre tous les moyens raisonnables pour assurer des séances de qualité et sécurisées.
La responsabilité de YogaOps ne saurait être engagée en cas de mauvaise exécution liée a une information incomplète ou inexacte fournie par la cliente, ou a un cas de force majeure.

8. Propriété intellectuelle
Les contenus, supports, textes, visuels et méthodes proposes restent la propriété de YogaOps, sauf mention contraire.

9. Données personnelles
Les données collectées via le site sont utilisées pour la gestion des réservations, la relation client et le suivi administratif.

10. Médiation de la consommation
Conformément aux articles L.612-1 et suivants du Code de la consommation, la cliente peut recourir gratuitement a un médiateur de la consommation en vue de la résolution amiable d'un litige.
Nom et coordonnées du médiateur: à compléter.

11. Droit applicable
Les présentes CGV sont soumises au droit français.

12. Informations micro-entreprise
Statut: micro-entreprise.
TVA non applicable, article 293 B du CGI (si franchise en base applicable).`;

const CGU_TEMPLATE = `CGU - Conditions Générales d'Utilisation

1. Objet
Les présentes CGU encadrent l'accès et l'utilisation du site YogaOps.

2. Acceptation
En naviguant sur le site, l'utilisatrice reconnaît avoir pris connaissance des CGU et les accepter sans réserve.

3. Accès au site
Le site est accessible 24h/24, 7j/7, sauf interruption pour maintenance, mise a jour ou cas de force majeure.

4. Utilisation du site
L'utilisatrice s'engage a:
- fournir des informations exactes lors des formulaires;
- ne pas porter atteinte au bon fonctionnement du site;
- ne pas tenter d'accéder de manière non autorisée aux données ou systèmes.

5. Contenus et propriété intellectuelle
L'ensemble des contenus du site (marque, textes, photos, graphismes, logos) est protégé.
Toute reproduction, représentation ou diffusion sans autorisation préalable est interdite.

6. Liens externes
Le site peut contenir des liens vers des sites tiers. YogaOps n'est pas responsable du contenu de ces sites externes.

7. Responsabilité
YogaOps met en œuvre des moyens raisonnables pour fournir des informations fiables et actualisées, sans garantir l'absence totale d'erreurs ou d'interruptions.

8. Données personnelles
L'utilisation du site peut entraîner la collecte de données personnelles strictement nécessaires au traitement des réservations et demandes de contact.

9. Modification des CGU
YogaOps peut modifier les présentes CGU à tout moment. La version en vigueur est celle publiée sur le site.

10. Droit applicable
Les présentes CGU sont soumises au droit français.`;

const LEGAL_NOTICE_TEMPLATE = `Mentions légales (Micro-entreprise)

1. Éditeur du site
Nom commercial: YogaOps
Responsable de publication: la professeure exploitante du service
Email de contact: contact@yogaops.fr
Téléphone: +33 6 00 00 00 00
Statut juridique: micro-entreprise
Nom / Prénom de l'exploitante: à compléter
Adresse de domiciliation: à compléter
SIREN: à compléter
RCS/RM: à compléter si applicable
TVA: TVA non applicable, article 293 B du CGI (si franchise en base)

2. Hébergement
Hébergeur: à compléter avec les informations de votre hébergeur (raison sociale, adresse, contact).

3. Activité
Le site propose des services de réservation de séances de yoga (en ligne, présentiel et interventions en entreprise).

4. Propriété intellectuelle
Les contenus du site sont protégés par le droit de la propriété intellectuelle.
Toute reproduction, adaptation ou publication, totale ou partielle, sans autorisation écrite est interdite.

5. Données personnelles
Les informations collectées via les formulaires sont utilisées pour gérer les réservations, répondre aux demandes et assurer le suivi client.
Les données sont conservées uniquement pendant la durée nécessaire à ces finalités, sauf obligation légale contraire.

6. Cookies et mesures d'audience
Le site peut utiliser des cookies techniques nécessaires a son fonctionnement.
En cas d'ajout de cookies de mesure d'audience ou marketing, un bandeau de consentement doit être mis en place.

7. Médiation de la consommation
Conformément au Code de la consommation, vous pouvez recourir gratuitement a un médiateur de la consommation en cas de litige.
Nom et coordonnées du médiateur: à compléter.

8. Contact
Pour toute question juridique ou relative à vos données, vous pouvez contacter YogaOps via l'email indique ci-dessus.`;

const PRIVACY_TEMPLATE = `Politique de confidentialité

1. Responsable du traitement
YogaOps, exploité en micro-entreprise. Contact : contact@yogaops.fr.

2. Données collectées
- Création de compte : nom, prénom, adresse e-mail, téléphone, mot de passe (conservé sous forme chiffrée).
- Réservations et achats : séances réservées, cartes de crédits, historique des paiements, acceptation des CGV (date, heure et version).
- Formulaires de contact et d'inscription aux ateliers : les informations que vous saisissez.
Les paiements par carte bancaire sont traités par Stripe : YogaOps ne voit ni ne conserve votre numéro de carte.

3. Finalités
Gérer votre compte, vos réservations et vos crédits, vous envoyer les e-mails liés à vos séances (confirmation, annulation, reçu, rappel d'expiration), répondre à vos demandes et respecter nos obligations légales et comptables.

4. Cookies
Le site utilise uniquement des cookies strictement nécessaires à son fonctionnement (session de connexion à votre compte). Aucun cookie de mesure d'audience ni de publicité n'est déposé.

5. Durée de conservation
Vos données sont conservées pendant la durée de la relation commerciale, puis pendant les durées légales applicables (par exemple pour les pièces comptables).

6. Vos droits
Conformément au RGPD, vous disposez d'un droit d'accès, de rectification, d'effacement, d'opposition, de limitation et de portabilité de vos données. Pour les exercer, écrivez à contact@yogaops.fr. Vous pouvez aussi adresser une réclamation à la CNIL (www.cnil.fr).`;

/** Phrase affichée sous le prix de chaque cours, avec un lien vers les cartes. */
export const DEFAULT_COURSE_CREDITS_TEXT = "Des cartes de crédits sont aussi disponibles.";

export type WorkshopItem = {
  title: string;
  description: string;
};

export type LandingContent = {
  heroTitle: string;
  heroSubtitle: string;
  heroIntro: string;
  heroImage1Url: string;
  heroImage2Url: string;
  collectiveOfferImageUrl: string;
  individualOfferImageUrl: string;
  presentielOfferImageUrl: string;
  techWomenOfferImageUrl: string;
  whyTitle: string;
  whyParagraphs: string[];
  formatTitle: string;
  formatText: string;
  formatItems: string[];
  techWomenLabel: string;
  techWomenTitle: string;
  techWomenParagraphs: string[];
  techWomenCtaLabel: string;
  offerCollectiveLabel: string;
  offerCollectiveTitle: string;
  offerCollectiveDescription: string;
  offerCollectiveMeta: string[];
  offerTechLabel: string;
  offerTechTitle: string;
  offerTechDescription: string;
  offerTechMeta: string[];
  offerIndividualLabel: string;
  offerIndividualTitle: string;
  offerIndividualDescription: string;
  offerIndividualMeta: string[];
  specializationMessage: string;
  fatigueMessage: string;
  enterpriseMessage: string;
  outdoorMessage: string;
  firstSessionOffer: string;
  socialProofTitle: string;
  socialProofItems: string[];
  chairYogaTitle: string;
  chairYogaText: string;
  chairYogaItems: string[];
  chairYogaImageUrl: string;
  entreprisesHeroTitle: string;
  entreprisesHeroText: string;
  entreprisesWhyTitle: string;
  entreprisesWhyItems: string[];
  entreprisesHowTitle: string;
  entreprisesHowItems: string[];
  entreprisesCtaLabel: string;
  ateliersPageTitle: string;
  ateliersPageIntro: string;
  ateliersWorkshops: string;
  ateliersAnnounceText: string;
  ateliersSignupTitle: string;
  ateliersSignupButtonLabel: string;
  ateliersBlogTitle: string;
  ateliersBlogIntro: string;
  homepageSectionOrder: HomepageSectionId[];
  reserverCollectiveWeekdays: string[];
  reserverTechWomenWeekdays: string[];
  reserverIndividualWeekdays: string[];
  reserverTechWomenMatch: string;
  teacherBioTitle: string;
  teacherBioText: string;
  teacherPhotoUrl: string;
  practicalInfoTitle: string;
  practicalInfoItems: string[];
  finalCtaTitle: string;
  finalCtaText: string;
  finalCtaButtonLabel: string;
  footerAddress: string;
  footerPhone: string;
  footerEmail: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  linkedinUrl: string;
  cgvContent: string;
  cguContent: string;
  legalNoticeContent: string;
  privacyContent: string;
  offerCollectiveSchedule: string;
  offerTechSchedule: string;
  offerIndividualSchedule: string;
  offerCollectiveCredits: string;
  offerTechCredits: string;
  offerIndividualCredits: string;
  extraOfferTitle: string;
  extraOfferDescription: string;
  extraOfferPrice: string;
  extraOfferButtonLabel: string;
  extraOfferButtonUrl: string;
  updatedAt?: string;
};

export function isCustomUploadedImage(url: string): boolean {
  const value = url.trim();
  return value.startsWith("/media/") || value.startsWith("/uploads/");
}

export function isStockPlaceholderImage(url: string): boolean {
  const value = url.trim();
  if (!value) return true;
  return value.includes("pexels.com") || value.includes("images.pexels");
}

/** Grande photo du bandeau : principale, ou secondaire si c'est la seule photo uploadee. */
export function resolveHeroBannerImageUrl(heroImage1Url: string, heroImage2Url: string): string {
  const primary = heroImage1Url.trim();
  const secondary = heroImage2Url.trim();
  if (isCustomUploadedImage(primary)) return primary;
  if (isCustomUploadedImage(secondary) && isStockPlaceholderImage(primary)) return secondary;
  return primary || secondary;
}

export function withImageCacheBust(url: string, version: string): string {
  if (!url.trim() || !version.trim()) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${encodeURIComponent(version)}`;
}

export const defaultWorkshopItems: WorkshopItem[] = [
  {
    title: 'Atelier "Reprise / Transition"',
    description:
      "Pensé pour les périodes de reprise (post-maternité, changement d'entreprise, de poste, nouvelle organisation) : retrouver un rythme corporel stable dans une période de changement.",
  },
  {
    title: 'Atelier "Pic de charge"',
    description:
      "Pour les périodes de forte intensité (sprint, clôture, pic recrutement IT, deadline) : des outils rapides à mobiliser quand le temps manque.",
  },
  {
    title: 'Atelier "Sommeil et récupération"',
    description:
      "Un temps plus long et plus calme (relâchement guide) pour travailler sur la qualité de la récupération.",
  },
];

export function serializeWorkshopItems(items: WorkshopItem[]): string {
  return items.map((item) => `${item.title}|${item.description}`).join("\n");
}

export function parseWorkshopItems(raw: string | null | undefined, fallback: WorkshopItem[]): WorkshopItem[] {
  if (!raw) return fallback;
  const items = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf("|");
      if (separator === -1) return { title: line, description: "" };
      return {
        title: line.slice(0, separator).trim(),
        description: line.slice(separator + 1).trim(),
      };
    });
  return items.length > 0 ? items : fallback;
}

const HERO_COPY_VERSION = "2026-12-accueil";

export const defaultLandingContent: LandingContent = {
  heroTitle: "La pause qui vous fait souffler",
  heroSubtitle:
    "Pour toutes les femmes derrière un écran — avec un espace pensé pour celles de la tech",
  heroImage1Url:
    "https://images.pexels.com/photos/4050315/pexels-photo-4050315.jpeg?auto=compress&cs=tinysrgb&w=1200",
  heroImage2Url:
    "https://images.pexels.com/photos/3822863/pexels-photo-3822863.jpeg?auto=compress&cs=tinysrgb&w=1200",
  collectiveOfferImageUrl:
    "https://images.pexels.com/photos/4056529/pexels-photo-4056529.jpeg?auto=compress&cs=tinysrgb&w=1200",
  individualOfferImageUrl:
    "https://images.pexels.com/photos/7978244/pexels-photo-7978244.jpeg?auto=compress&cs=tinysrgb&w=1200",
  presentielOfferImageUrl:
    "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=1200",
  heroIntro:
    "Des séances de mouvement, de respiration et de relâchement, pour souffler sans quitter votre poste. Pas de posture parfaite à atteindre. Pas de discours à suivre. Juste une vraie pause, opérationnelle.",
  whyTitle: "Un espace pour ralentir",
  whyParagraphs: [
    "Entre écrans, réunions et responsabilités, le rythme du quotidien laisse peu de place pour souffler.",
    "YogaOps est un espace pour revenir à l'essentiel : respirer, relâcher, se recentrer.",
    "Des séances courtes, accessibles et sans performance, conçues pour s'intégrer naturellement dans vos journées.",
  ],
  formatTitle: "Des séances adaptées à votre rythme",
  formatText: "Et à votre emploi du temps.",
  formatItems: [
    "Cours en ligne",
    "Petits groupes",
    "Accompagnement individuel",
    "Yoga en entreprise sur demande",
  ],
  techWomenLabel: "Femmes de la tech",
  techWomenTitle: "Une attention particulière aux femmes de la tech",
  techWomenParagraphs: [
    "Dev, PM, data, RH tech, freelances… Le quotidien de la tech ajoute souvent une couche : environnements majoritairement masculins, charge mentale liée à la disponibilité permanente, sentiment de devoir constamment prouver sa légitimité.",
    "YogaOps propose un créneau et un espace pensés spécifiquement pour les femmes de la tech — un moment où souffler ne demande aucune justification.",
  ],
  techWomenCtaLabel: "Réserver le cours du vendredi",
  offerCollectiveLabel: "Séances collectives — en ligne",
  offerCollectiveTitle: "Votre pause opérationnelle",
  offerCollectiveDescription: "",
  offerCollectiveMeta: [
    "Mardi midi",
    "En ligne",
    "5 personnes max",
    "Première séance offerte",
    "Séance à l'unité : 12 €",
    "Carte de crédits disponible",
  ],
  techWomenOfferImageUrl:
    "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=1200",
  offerTechLabel: "Séances collectives du vendredi — en ligne",
  offerTechTitle: "Votre reset, entre femmes tech",
  offerTechDescription: "",
  offerTechMeta: [
    "Vendredi midi",
    "En ligne",
    "5 personnes max",
    "Première séance offerte",
    "Séance à l'unité : 12 €",
  ],
  offerIndividualLabel: "Accompagnement individuel",
  offerIndividualTitle: "Votre pause, sur-mesure",
  offerIndividualDescription: "",
  offerIndividualMeta: [
    "1h",
    "En ligne ou en présentiel",
    "Sur rendez-vous",
  ],
  specializationMessage:
    "sortir du mode automatique",
  fatigueMessage:
    "bouger en douceur",
  enterpriseMessage:
    "déconnecter des écrans",
  outdoorMessage:
    "retrouver du calme et de la clarté mentale",
  firstSessionOffer: "Votre première vraie pause offerte\nSans engagement",
  socialProofTitle: "Expériences vécues",
  socialProofItems: [
    "Super cours ! Basma explique très bien, c'est facile à suivre et très relaxant. Je recommande. – Julia",
    "Chaque séance est adaptée à mes besoins. Un vrai moment pour moi. – Maha",
    "Je pratique entre midi et deux depuis plusieurs mois. Une vraie parenthèse de calme dans mes journées. – AB",
  ],
  chairYogaTitle: "Yoga en entreprise",
  chairYogaText:
    "Offrez à vos équipes un moment pour souffler, bouger et se recentrer sans quitter leur poste de travail.",
  chairYogaItems: [
    "Réduire le stress et la charge mentale",
    "Retrouver du focus et de la clarté mentale",
    "Améliorer la concentration au quotidien",
    "Format flexible : en ligne ou sur site",
  ],
  chairYogaImageUrl:
    "https://images.pexels.com/photos/7173032/pexels-photo-7173032.jpeg?auto=compress&cs=tinysrgb&w=1200",
  entreprisesHeroTitle:
    "Offrez à vos équipes une vraie pause, sans qu'elles quittent leur poste",
  entreprisesHeroText:
    "Les journées en entreprise tech et digitale sont denses : sprints, deadlines, réunions à la chaîne. YogaOps propose des séances de mouvement et de respiration directement intégrées à la journée de travail — en ligne ou sur site.",
  entreprisesWhyTitle: "Pourquoi le proposer à vos équipes",
  entreprisesWhyItems: [
    "Prévenir les tensions liées à la sédentarité et au travail d'écran prolonge",
    "Offrir une vraie coupure au milieu d'une journée chargée, sans organisation complexe",
    "Renforcer la marque employeur et l'attention portée au bien-être au travail",
    "Un format particulièrement pertinent pour les équipes avec une forte proportion de femmes dans la tech",
  ],
  entreprisesHowTitle: "Comment ca fonctionne",
  entreprisesHowItems: [
    "Séances ponctuelles ou programme sur plusieurs semaines",
    "Format 30 à 45 minutes, en ligne ou sur site",
    "Adapte au niveau et au rythme de vos équipes, aucune expérience requise",
  ],
  entreprisesCtaLabel: "Demander une pause sur mesure pour mon équipe",
  ateliersPageTitle: "Des temps forts autour de ce qui pèse le plus dans votre quotidien",
  ateliersPageIntro:
    "Au-delà des séances régulières, les ateliers YogaOps prennent le temps d'aller plus loin sur une thématique précise.",
  ateliersWorkshops: serializeWorkshopItems(defaultWorkshopItems),
  ateliersAnnounceText:
    "Les prochains ateliers, dates et lieux, seront annonces très prochainement. Envie d'être prévenue en priorité ?",
  ateliersSignupTitle: "Être informée des prochaines dates",
  ateliersSignupButtonLabel: "Être informée des prochaines dates",
  ateliersBlogTitle: "Le blog YogaOps",
  ateliersBlogIntro: "Mini articles simples et utiles pour le quotidien.",
  homepageSectionOrder: [...DEFAULT_HOMEPAGE_SECTION_ORDER],
  reserverCollectiveWeekdays: [...DEFAULT_RESERVER_WEEKDAYS.collective],
  reserverTechWomenWeekdays: [...DEFAULT_RESERVER_WEEKDAYS.techWomen],
  reserverIndividualWeekdays: [...DEFAULT_RESERVER_WEEKDAYS.individual],
  reserverTechWomenMatch: "vendredi",
  teacherPhotoUrl:
    "https://images.pexels.com/photos/3822863/pexels-photo-3822863.jpeg?auto=compress&cs=tinysrgb&w=800",
  teacherBioTitle: "Une pratique ancrée dans la vraie vie",
  teacherBioText:
    "Je suis Basma. Recruteuse IT freelance. Certifiée en Hatha, Vinyasa et Nidra. Formée au mouvement, à la respiration et au relâchement.\n\nJ'ai passé plusieurs années dans le recrutement tech. Les écrans. Les réunions, les entretiens qui s'enchaînent. Une charge mentale qui ne s'arrête jamais vraiment.\n\nLe mouvement et la respiration m'ont appris à prendre soin de moi. Entre deux appels, dans des journées qui ne laissaient aucune place pour souffler.\n\nEn en parlant autour de moi, j'ai compris que je n'étais pas la seule. Beaucoup de femmes du digital et de la tech vivent le même rythme, sans espace pour le relâcher.\n\nYogaOps est né de ce constat.",
  practicalInfoTitle: "Ce que ces séances vous apportent",
  practicalInfoItems: [
    "Apaisement du stress et de la charge mentale",
    "Détente profonde du corps",
    "Amélioration de la posture au quotidien",
    "Souplesse et tonicité en douceur",
    "Clarté mentale et énergie renouvelée",
  ],
  finalCtaTitle: "Prête à faire une vraie pause ?",
  finalCtaText: "Première séance offerte",
  finalCtaButtonLabel: "Réserver ma pause découverte",
  footerAddress: "Carrières-sous-Poissy",
  footerPhone: "07 60 44 13 72",
  footerEmail: "basma@yogaops.fr",
  facebookUrl: "https://www.facebook.com/",
  instagramUrl: "https://www.instagram.com/",
  tiktokUrl: "https://www.tiktok.com/",
  linkedinUrl: "https://www.linkedin.com/",
  cgvContent:
    CGV_TEMPLATE,
  cguContent:
    CGU_TEMPLATE,
  legalNoticeContent:
    LEGAL_NOTICE_TEMPLATE,
  privacyContent: PRIVACY_TEMPLATE,
  offerCollectiveSchedule: "Mardi, 12h20 à 13h",
  offerTechSchedule: "Vendredi, 12h20 à 13h",
  offerIndividualSchedule: "Créneaux à fixer via WhatsApp",
  offerCollectiveCredits: DEFAULT_COURSE_CREDITS_TEXT,
  offerTechCredits: DEFAULT_COURSE_CREDITS_TEXT,
  offerIndividualCredits: DEFAULT_COURSE_CREDITS_TEXT,
  extraOfferTitle: "",
  extraOfferDescription: "",
  extraOfferPrice: "",
  extraOfferButtonLabel: "",
  extraOfferButtonUrl: "",
  updatedAt: "",
};

function parseItems(raw: string | null | undefined, fallback: string[]): string[] {
  if (!raw) return fallback;
  const items = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return items.length > 0 ? items : fallback;
}

let ensureLandingContentTablePromise: Promise<void> | null = null;

export async function ensureLandingContentTable() {
  if (ensureLandingContentTablePromise) {
    await ensureLandingContentTablePromise;
    return;
  }

  ensureLandingContentTablePromise = (async () => {
    await ensureLandingContentTableInner();
  })();

  try {
    await ensureLandingContentTablePromise;
  } finally {
    ensureLandingContentTablePromise = null;
  }
}

async function ensureLandingContentTableInner() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS LandingContent (
      id INTEGER PRIMARY KEY,
      heroTitle TEXT NOT NULL,
      heroIntro TEXT NOT NULL,
      specializationMessage TEXT NOT NULL,
      fatigueMessage TEXT NOT NULL,
      enterpriseMessage TEXT NOT NULL,
      outdoorMessage TEXT NOT NULL,
      firstSessionOffer TEXT NOT NULL,
      socialProofTitle TEXT NOT NULL,
      socialProofItems TEXT NOT NULL,
      teacherBioTitle TEXT NOT NULL,
      teacherBioText TEXT NOT NULL,
      practicalInfoTitle TEXT NOT NULL,
      practicalInfoItems TEXT NOT NULL,
      finalCtaTitle TEXT NOT NULL,
      finalCtaText TEXT NOT NULL,
      finalCtaButtonLabel TEXT NOT NULL,
      footerAddress TEXT NOT NULL,
      footerPhone TEXT NOT NULL,
      footerEmail TEXT NOT NULL,
      facebookUrl TEXT NOT NULL,
      instagramUrl TEXT NOT NULL,
      tiktokUrl TEXT NOT NULL,
      linkedinUrl TEXT NOT NULL,
      cgvContent TEXT NOT NULL,
      cguContent TEXT NOT NULL,
      legalNoticeContent TEXT NOT NULL,
      updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const columns = (await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
    "PRAGMA table_info(LandingContent)",
  )) as Array<Record<string, unknown>>;
  const existingColumns = new Set(
    columns
      .map((column) => String(column.name ?? column.Name ?? ""))
      .filter(Boolean),
  );
  const requiredColumns = [
    "specializationMessage",
    "footerAddress",
    "footerPhone",
    "footerEmail",
    "facebookUrl",
    "instagramUrl",
    "tiktokUrl",
    "linkedinUrl",
    "cgvContent",
    "cguContent",
    "legalNoticeContent",
    "privacyContent",
    "offerCollectiveSchedule",
    "offerTechSchedule",
    "offerIndividualSchedule",
    "offerCollectiveCredits",
    "offerTechCredits",
    "offerIndividualCredits",
    "extraOfferTitle",
    "extraOfferDescription",
    "extraOfferPrice",
    "extraOfferButtonLabel",
    "extraOfferButtonUrl",
    "dataFixesVersion",
    "heroImage1Url",
    "heroImage2Url",
    "collectiveOfferImageUrl",
    "individualOfferImageUrl",
    "presentielOfferImageUrl",
    "techWomenOfferImageUrl",
    "teacherPhotoUrl",
    "chairYogaTitle",
    "chairYogaText",
    "chairYogaItems",
    "chairYogaImageUrl",
    "heroSubtitle",
    "whyTitle",
    "whyParagraphs",
    "formatTitle",
    "formatText",
    "formatItems",
    "techWomenLabel",
    "techWomenTitle",
    "techWomenParagraphs",
    "techWomenCtaLabel",
    "offerCollectiveLabel",
    "offerCollectiveTitle",
    "offerCollectiveDescription",
    "offerCollectiveMeta",
    "offerTechLabel",
    "offerTechTitle",
    "offerTechDescription",
    "offerTechMeta",
    "offerIndividualLabel",
    "offerIndividualTitle",
    "offerIndividualDescription",
    "offerIndividualMeta",
    "entreprisesHeroTitle",
    "entreprisesHeroText",
    "entreprisesWhyTitle",
    "entreprisesWhyItems",
    "entreprisesHowTitle",
    "entreprisesHowItems",
    "entreprisesCtaLabel",
    "ateliersPageTitle",
    "ateliersPageIntro",
    "ateliersWorkshops",
    "ateliersAnnounceText",
    "ateliersSignupTitle",
    "ateliersSignupButtonLabel",
    "ateliersBlogTitle",
    "ateliersBlogIntro",
    "homepageSectionOrder",
    "reserverCollectiveWeekdays",
    "reserverTechWomenWeekdays",
    "reserverIndividualWeekdays",
    "reserverTechWomenMatch",
    "heroCopyVersion",
    "spellingVersion",
  ];

  for (const column of requiredColumns) {
    if (existingColumns.has(column)) continue;
    try {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE LandingContent ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`,
      );
      existingColumns.add(column);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // Course critique (plusieurs appels simultanés) ou colonne déjà présente.
      if (/duplicate column name/i.test(message)) {
        existingColumns.add(column);
        continue;
      }
      throw error;
    }
  }
}

export async function seedLandingContentIfMissing() {
  await ensureLandingContentTable();

  const existing = (await prisma.$queryRawUnsafe<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM LandingContent WHERE id = 1",
  )) as { count: number }[];
  const hasRow = Number(existing?.[0]?.count ?? 0) > 0;
  if (hasRow) return;

  await prisma.$executeRawUnsafe(
    `INSERT INTO LandingContent (
      id, heroTitle, heroIntro, specializationMessage, fatigueMessage, enterpriseMessage, outdoorMessage, firstSessionOffer,
      socialProofTitle, socialProofItems, teacherBioTitle, teacherBioText, practicalInfoTitle,
      practicalInfoItems, finalCtaTitle, finalCtaText, finalCtaButtonLabel, footerAddress,
      footerPhone, footerEmail, facebookUrl, instagramUrl, tiktokUrl, linkedinUrl,
      cgvContent, cguContent, legalNoticeContent, updatedAt
    ) VALUES (
      1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP
    )`,
    defaultLandingContent.heroTitle,
    defaultLandingContent.heroIntro,
    defaultLandingContent.specializationMessage,
    defaultLandingContent.fatigueMessage,
    defaultLandingContent.enterpriseMessage,
    defaultLandingContent.outdoorMessage,
    defaultLandingContent.firstSessionOffer,
    defaultLandingContent.socialProofTitle,
    defaultLandingContent.socialProofItems.join("\n"),
    defaultLandingContent.teacherBioTitle,
    defaultLandingContent.teacherBioText,
    defaultLandingContent.practicalInfoTitle,
    defaultLandingContent.practicalInfoItems.join("\n"),
    defaultLandingContent.finalCtaTitle,
    defaultLandingContent.finalCtaText,
    defaultLandingContent.finalCtaButtonLabel,
    defaultLandingContent.footerAddress,
    defaultLandingContent.footerPhone,
    defaultLandingContent.footerEmail,
    defaultLandingContent.facebookUrl,
    defaultLandingContent.instagramUrl,
    defaultLandingContent.tiktokUrl,
    defaultLandingContent.linkedinUrl,
    defaultLandingContent.cgvContent,
    defaultLandingContent.cguContent,
    defaultLandingContent.legalNoticeContent,
  );
}

export async function upgradeLegalTemplatesIfNeeded() {
  await ensureLandingContentTable();

  // Upgrade legacy placeholder legal texts, without overriding custom edits.
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET cgvContent = ?,
         cguContent = ?,
         legalNoticeContent = ?
     WHERE id = 1
       AND (
         cgvContent LIKE 'CGV - Conditions Generales de Vente%'
         OR cguContent LIKE 'CGU - Conditions Generales d Utilisation%'
         OR legalNoticeContent LIKE 'Mentions legales%'
       )`,
    CGV_TEMPLATE,
    CGU_TEMPLATE,
    LEGAL_NOTICE_TEMPLATE,
  );

  // Explicit upgrade path for prior non-micro templates added in earlier versions.
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET cgvContent = ?,
         legalNoticeContent = ?
     WHERE id = 1
       AND (
         cgvContent LIKE 'CGV - Conditions Generales de Vente%'
         OR legalNoticeContent LIKE 'Mentions legales%'
       )`,
    CGV_TEMPLATE,
    LEGAL_NOTICE_TEMPLATE,
  );
}

type LandingRow = {
  heroTitle: string;
  heroSubtitle: string;
  heroIntro: string;
  heroImage1Url: string;
  heroImage2Url: string;
  collectiveOfferImageUrl: string;
  individualOfferImageUrl: string;
  presentielOfferImageUrl: string;
  techWomenOfferImageUrl: string;
  whyTitle: string;
  whyParagraphs: string;
  formatTitle: string;
  formatText: string;
  formatItems: string;
  techWomenLabel: string;
  techWomenTitle: string;
  techWomenParagraphs: string;
  techWomenCtaLabel: string;
  offerCollectiveLabel: string;
  offerCollectiveTitle: string;
  offerCollectiveDescription: string;
  offerCollectiveMeta: string;
  offerTechLabel: string;
  offerTechTitle: string;
  offerTechDescription: string;
  offerTechMeta: string;
  offerIndividualLabel: string;
  offerIndividualTitle: string;
  offerIndividualDescription: string;
  offerIndividualMeta: string;
  specializationMessage: string;
  fatigueMessage: string;
  enterpriseMessage: string;
  outdoorMessage: string;
  firstSessionOffer: string;
  socialProofTitle: string;
  socialProofItems: string;
  chairYogaTitle: string;
  chairYogaText: string;
  chairYogaItems: string;
  chairYogaImageUrl: string;
  entreprisesHeroTitle: string;
  entreprisesHeroText: string;
  entreprisesWhyTitle: string;
  entreprisesWhyItems: string;
  entreprisesHowTitle: string;
  entreprisesHowItems: string;
  entreprisesCtaLabel: string;
  ateliersPageTitle: string;
  ateliersPageIntro: string;
  ateliersWorkshops: string;
  ateliersAnnounceText: string;
  ateliersSignupTitle: string;
  ateliersSignupButtonLabel: string;
  ateliersBlogTitle: string;
  ateliersBlogIntro: string;
  homepageSectionOrder: string;
  reserverCollectiveWeekdays: string;
  reserverTechWomenWeekdays: string;
  reserverIndividualWeekdays: string;
  reserverTechWomenMatch: string;
  teacherBioTitle: string;
  teacherBioText: string;
  teacherPhotoUrl: string;
  practicalInfoTitle: string;
  practicalInfoItems: string;
  finalCtaTitle: string;
  finalCtaText: string;
  finalCtaButtonLabel: string;
  footerAddress: string;
  footerPhone: string;
  footerEmail: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  linkedinUrl: string;
  cgvContent: string;
  cguContent: string;
  legalNoticeContent: string;
  privacyContent: string;
  offerCollectiveSchedule: string;
  offerTechSchedule: string;
  offerIndividualSchedule: string;
  offerCollectiveCredits: string;
  offerTechCredits: string;
  offerIndividualCredits: string;
  extraOfferTitle: string;
  extraOfferDescription: string;
  extraOfferPrice: string;
  extraOfferButtonLabel: string;
  extraOfferButtonUrl: string;
  updatedAt?: string;
};

export async function upgradeOfferImagesIfEmpty() {
  await ensureLandingContentTable();

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET collectiveOfferImageUrl = ?
     WHERE id = 1 AND (collectiveOfferImageUrl IS NULL OR collectiveOfferImageUrl = '')`,
    defaultLandingContent.collectiveOfferImageUrl,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET individualOfferImageUrl = ?
     WHERE id = 1 AND (individualOfferImageUrl IS NULL OR individualOfferImageUrl = '')`,
    defaultLandingContent.individualOfferImageUrl,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET presentielOfferImageUrl = ?
     WHERE id = 1 AND (presentielOfferImageUrl IS NULL OR presentielOfferImageUrl = '')`,
    defaultLandingContent.presentielOfferImageUrl,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET chairYogaImageUrl = ?
     WHERE id = 1 AND (chairYogaImageUrl IS NULL OR chairYogaImageUrl = '')`,
    defaultLandingContent.chairYogaImageUrl,
  );
}

export async function upgradeCollectiveOfferImageIfLegacy() {
  await ensureLandingContentTable();

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET collectiveOfferImageUrl = ?
     WHERE id = 1
       AND (
         collectiveOfferImageUrl LIKE '%5474295%'
         OR collectiveOfferImageUrl LIKE '%5474292%'
       )`,
    defaultLandingContent.collectiveOfferImageUrl,
  );
}

export async function upgradeHomeSectionsIfEmpty() {
  await ensureLandingContentTable();
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET heroSubtitle = ? WHERE id = 1 AND (heroSubtitle IS NULL OR heroSubtitle = '')`,
    defaultLandingContent.heroSubtitle,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET whyTitle = ? WHERE id = 1 AND (whyTitle IS NULL OR whyTitle = '')`,
    defaultLandingContent.whyTitle,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET whyParagraphs = ? WHERE id = 1 AND (whyParagraphs IS NULL OR whyParagraphs = '')`,
    defaultLandingContent.whyParagraphs.join("\n"),
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET formatTitle = ? WHERE id = 1 AND (formatTitle IS NULL OR formatTitle = '' OR formatTitle = 'Une pratique adaptee a votre rythme')`,
    defaultLandingContent.formatTitle,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET formatText = ? WHERE id = 1 AND (formatText IS NULL OR formatText = '')`,
    defaultLandingContent.formatText,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET formatItems = ? WHERE id = 1 AND (formatItems IS NULL OR formatItems = '')`,
    defaultLandingContent.formatItems.join("\n"),
  );
}

/** Remet les titres marketing des cartes offres si encore en version générique. */
export async function upgradeOfferMarketingCopyIfLegacy() {
  await ensureLandingContentTable();

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET offerCollectiveLabel = ? WHERE id = 1 AND offerCollectiveLabel IN ('Seances collectives en ligne', 'Séances collectives en ligne', 'Cours collectifs')`,
    defaultLandingContent.offerCollectiveLabel,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET offerCollectiveTitle = ? WHERE id = 1 AND offerCollectiveTitle IN ('Seances collectives en ligne', 'Séances collectives en ligne', 'Yoga collectif en ligne')`,
    defaultLandingContent.offerCollectiveTitle,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET offerCollectiveMeta = ? WHERE id = 1 AND (offerCollectiveMeta LIKE 'Tous les mardis%' OR offerCollectiveMeta LIKE 'En ligne%Paiement CB%' OR offerCollectiveMeta = 'En ligne\nPaiement CB\nCartes de crédits')`,
    defaultLandingContent.offerCollectiveMeta.join("\n"),
  );

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET offerTechLabel = ? WHERE id = 1 AND offerTechLabel IN ('Séance Femmes Tech', 'Seance Femmes Tech')`,
    defaultLandingContent.offerTechLabel,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET offerTechTitle = ? WHERE id = 1 AND offerTechTitle IN ('Séance Femmes Tech', 'Seance Femmes Tech')`,
    defaultLandingContent.offerTechTitle,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET offerTechMeta = ? WHERE id = 1 AND offerTechMeta LIKE 'Tous les vendredis%'`,
    defaultLandingContent.offerTechMeta.join("\n"),
  );

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET offerIndividualLabel = ? WHERE id = 1 AND offerIndividualLabel IN ('Accompagnement individuel', 'Yoga individuel')`,
    defaultLandingContent.offerIndividualLabel,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET offerIndividualTitle = ? WHERE id = 1 AND offerIndividualTitle IN ('Accompagnement individuel')`,
    defaultLandingContent.offerIndividualTitle,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET offerIndividualMeta = ? WHERE id = 1 AND (offerIndividualMeta LIKE 'En ligne ou à Carrières%' OR offerIndividualMeta = 'En ligne\nÀ l''unité\nCartes de crédits')`,
    defaultLandingContent.offerIndividualMeta.join("\n"),
  );
}

async function upgradeColumnIfEmpty(column: string, value: string) {
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET ${column} = ? WHERE id = 1 AND (${column} IS NULL OR ${column} = '')`,
    value,
  );
}

async function cleanupLegacyReserverWeekdaysInDb() {
  const rows = (await prisma.$queryRawUnsafe<
    Array<{
      reserverCollectiveWeekdays: string;
      reserverTechWomenWeekdays: string;
      reserverIndividualWeekdays: string;
    }>
  >(
    "SELECT reserverCollectiveWeekdays, reserverTechWomenWeekdays, reserverIndividualWeekdays FROM LandingContent WHERE id = 1 LIMIT 1",
  )) as Array<{
    reserverCollectiveWeekdays: string;
    reserverTechWomenWeekdays: string;
    reserverIndividualWeekdays: string;
  }>;
  const row = rows?.[0];
  if (!row) return;

  const collective = normalizeLegacyReserverWeekdays(
    parseItems(row.reserverCollectiveWeekdays, []),
  );
  const techWomen = normalizeLegacyReserverWeekdays(
    parseItems(row.reserverTechWomenWeekdays, []),
  );
  const individual = normalizeLegacyReserverWeekdays(
    parseItems(row.reserverIndividualWeekdays, []),
  );

  const storedCollective = row.reserverCollectiveWeekdays?.trim() ?? "";
  const storedTechWomen = row.reserverTechWomenWeekdays?.trim() ?? "";
  const storedIndividual = row.reserverIndividualWeekdays?.trim() ?? "";

  if (
    storedCollective === collective.join("\n") &&
    storedTechWomen === techWomen.join("\n") &&
    storedIndividual === individual.join("\n")
  ) {
    return;
  }

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET reserverCollectiveWeekdays = ?,
         reserverTechWomenWeekdays = ?,
         reserverIndividualWeekdays = ?
     WHERE id = 1`,
    collective.join("\n"),
    techWomen.join("\n"),
    individual.join("\n"),
  );
}

export async function upgradeExpandedSectionsIfEmpty() {
  await ensureLandingContentTable();

  const textColumns: Array<[keyof LandingContent, string]> = [
    ["techWomenLabel", defaultLandingContent.techWomenLabel],
    ["techWomenTitle", defaultLandingContent.techWomenTitle],
    ["techWomenCtaLabel", defaultLandingContent.techWomenCtaLabel],
    ["offerCollectiveLabel", defaultLandingContent.offerCollectiveLabel],
    ["offerCollectiveTitle", defaultLandingContent.offerCollectiveTitle],
    ["offerTechLabel", defaultLandingContent.offerTechLabel],
    ["offerTechTitle", defaultLandingContent.offerTechTitle],
    ["offerIndividualLabel", defaultLandingContent.offerIndividualLabel],
    ["offerIndividualTitle", defaultLandingContent.offerIndividualTitle],
    ["entreprisesHeroTitle", defaultLandingContent.entreprisesHeroTitle],
    ["entreprisesHeroText", defaultLandingContent.entreprisesHeroText],
    ["entreprisesWhyTitle", defaultLandingContent.entreprisesWhyTitle],
    ["entreprisesHowTitle", defaultLandingContent.entreprisesHowTitle],
    ["entreprisesCtaLabel", defaultLandingContent.entreprisesCtaLabel],
    ["ateliersPageTitle", defaultLandingContent.ateliersPageTitle],
    ["ateliersPageIntro", defaultLandingContent.ateliersPageIntro],
    ["ateliersWorkshops", defaultLandingContent.ateliersWorkshops],
    ["ateliersAnnounceText", defaultLandingContent.ateliersAnnounceText],
    ["ateliersSignupTitle", defaultLandingContent.ateliersSignupTitle],
    ["ateliersSignupButtonLabel", defaultLandingContent.ateliersSignupButtonLabel],
    ["ateliersBlogTitle", defaultLandingContent.ateliersBlogTitle],
    ["ateliersBlogIntro", defaultLandingContent.ateliersBlogIntro],
    ["homepageSectionOrder", defaultLandingContent.homepageSectionOrder.join("\n")],
    ["reserverTechWomenMatch", defaultLandingContent.reserverTechWomenMatch],
    ["techWomenOfferImageUrl", defaultLandingContent.techWomenOfferImageUrl],
  ];

  for (const [column, value] of textColumns) {
    await upgradeColumnIfEmpty(column, value);
  }

  const arrayColumns: Array<[keyof LandingContent, string[]]> = [
    ["techWomenParagraphs", defaultLandingContent.techWomenParagraphs],
    ["offerCollectiveMeta", defaultLandingContent.offerCollectiveMeta],
    ["offerTechMeta", defaultLandingContent.offerTechMeta],
    ["offerIndividualMeta", defaultLandingContent.offerIndividualMeta],
    ["entreprisesWhyItems", defaultLandingContent.entreprisesWhyItems],
    ["entreprisesHowItems", defaultLandingContent.entreprisesHowItems],
    ["homepageSectionOrder", defaultLandingContent.homepageSectionOrder],
  ];

  for (const [column, value] of arrayColumns) {
    await upgradeColumnIfEmpty(column, value.join("\n"));
  }

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET reserverCollectiveWeekdays = ''
     WHERE id = 1 AND reserverCollectiveWeekdays IN ('mardi\njeudi', 'mardi', 'jeudi')`,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET reserverTechWomenWeekdays = ''
     WHERE id = 1 AND reserverTechWomenWeekdays = 'vendredi'`,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET reserverIndividualWeekdays = ''
     WHERE id = 1 AND reserverIndividualWeekdays LIKE '%lundi%'
       AND reserverIndividualWeekdays LIKE '%dimanche%'`,
  );

  await cleanupLegacyReserverWeekdaysInDb();

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET finalCtaButtonLabel = ?
     WHERE id = 1 AND finalCtaButtonLabel = 'Reserver une seance decouverte'`,
    defaultLandingContent.finalCtaButtonLabel,
  );

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET teacherBioTitle = ?,
         teacherBioText = ?
     WHERE id = 1
       AND teacherBioText LIKE '%ancienne recruteuse IT et aujourd hui professeure de yoga certifiee en Hatha et Vinyasa%'`,
    defaultLandingContent.teacherBioTitle,
    defaultLandingContent.teacherBioText,
  );
}

/**
 * Bascule une seule fois le hero vers les textes validés pour l'accueil.
 * Ensuite les modifications faites dans le backoffice ne sont plus écrasées.
 */
export async function upgradeHeroCopyOnce() {
  await ensureLandingContentTable();

  const rows = (await prisma.$queryRawUnsafe<Array<{ heroCopyVersion: string | null }>>(
    "SELECT heroCopyVersion FROM LandingContent WHERE id = 1 LIMIT 1",
  )) as Array<{ heroCopyVersion: string | null }>;
  if (!rows?.[0] || rows[0].heroCopyVersion === HERO_COPY_VERSION) return;

  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET heroTitle = ?,
         heroSubtitle = ?,
         heroIntro = ?,
         firstSessionOffer = ?,
         techWomenCtaLabel = ?,
         heroCopyVersion = ?
     WHERE id = 1`,
    defaultLandingContent.heroTitle,
    defaultLandingContent.heroSubtitle,
    defaultLandingContent.heroIntro,
    defaultLandingContent.firstSessionOffer,
    defaultLandingContent.techWomenCtaLabel,
    HERO_COPY_VERSION,
  );
}

const SPELLING_VERSION = "2026-12-orthographe";

/**
 * Corrige une seule fois les accents des textes déjà enregistrés en base
 * (les anciens textes par défaut étaient écrits sans accents).
 */
export async function upgradeStoredSpellingOnce() {
  await ensureLandingContentTable();

  const rows = (await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
    "SELECT * FROM LandingContent WHERE id = 1 LIMIT 1",
  )) as Array<Record<string, unknown>>;
  const row = rows?.[0];
  if (!row || row.spellingVersion === SPELLING_VERSION) return;

  const updates: Array<{ column: string; value: string }> = [];
  for (const [column, value] of Object.entries(row)) {
    if (!/^[A-Za-z0-9_]+$/.test(column)) continue;
    if (["id", "spellingVersion", "heroCopyVersion"].includes(column)) continue;
    if (typeof value !== "string" || !/\s/.test(value)) continue;
    if (/^\s*(https?:|data:|\/)/.test(value)) continue;
    const fixed = fixFrenchAccents(value);
    if (fixed !== value) updates.push({ column, value: fixed });
  }

  for (const { column, value } of updates) {
    await prisma.$executeRawUnsafe(
      `UPDATE LandingContent SET ${column} = ? WHERE id = 1`,
      value,
    );
  }
  await prisma.$executeRawUnsafe(
    "UPDATE LandingContent SET spellingVersion = ? WHERE id = 1",
    SPELLING_VERSION,
  );
}

const LANDING_COLUMNS = new Set<string>([
  "heroTitle",
  "heroSubtitle",
  "heroIntro",
  "heroImage1Url",
  "heroImage2Url",
  "collectiveOfferImageUrl",
  "individualOfferImageUrl",
  "presentielOfferImageUrl",
  "techWomenOfferImageUrl",
  "whyTitle",
  "whyParagraphs",
  "formatTitle",
  "formatText",
  "formatItems",
  "techWomenLabel",
  "techWomenTitle",
  "techWomenParagraphs",
  "techWomenCtaLabel",
  "offerCollectiveLabel",
  "offerCollectiveTitle",
  "offerCollectiveDescription",
  "offerCollectiveMeta",
  "offerTechLabel",
  "offerTechTitle",
  "offerTechDescription",
  "offerTechMeta",
  "offerIndividualLabel",
  "offerIndividualTitle",
  "offerIndividualDescription",
  "offerIndividualMeta",
  "specializationMessage",
  "fatigueMessage",
  "enterpriseMessage",
  "outdoorMessage",
  "firstSessionOffer",
  "socialProofTitle",
  "socialProofItems",
  "chairYogaTitle",
  "chairYogaText",
  "chairYogaItems",
  "chairYogaImageUrl",
  "entreprisesHeroTitle",
  "entreprisesHeroText",
  "entreprisesWhyTitle",
  "entreprisesWhyItems",
  "entreprisesHowTitle",
  "entreprisesHowItems",
  "entreprisesCtaLabel",
  "ateliersPageTitle",
  "ateliersPageIntro",
  "ateliersWorkshops",
  "ateliersAnnounceText",
  "ateliersSignupTitle",
  "ateliersSignupButtonLabel",
  "ateliersBlogTitle",
  "ateliersBlogIntro",
  "homepageSectionOrder",
  "reserverCollectiveWeekdays",
  "reserverTechWomenWeekdays",
  "reserverIndividualWeekdays",
  "reserverTechWomenMatch",
  "teacherBioTitle",
  "teacherBioText",
  "teacherPhotoUrl",
  "practicalInfoTitle",
  "practicalInfoItems",
  "finalCtaTitle",
  "finalCtaText",
  "finalCtaButtonLabel",
  "footerAddress",
  "footerPhone",
  "footerEmail",
  "facebookUrl",
  "instagramUrl",
  "tiktokUrl",
  "linkedinUrl",
  "cgvContent",
  "cguContent",
  "legalNoticeContent",
  "privacyContent",
  "offerCollectiveSchedule",
  "offerTechSchedule",
  "offerIndividualSchedule",
  "offerCollectiveCredits",
  "offerTechCredits",
  "offerIndividualCredits",
  "extraOfferTitle",
  "extraOfferDescription",
  "extraOfferPrice",
  "extraOfferButtonLabel",
  "extraOfferButtonUrl",
]);

/** Met à jour seulement les champs envoyés. Le reste de la ligne n'est pas réécrit. */
export async function updateLandingFields(
  fields: Partial<LandingContent>,
): Promise<void> {
  await seedLandingContentIfMissing();
  const assignments: string[] = [];
  const values: string[] = [];
  for (const [key, raw] of Object.entries(fields)) {
    if (!LANDING_COLUMNS.has(key) || raw === undefined) continue;
    assignments.push(`${key} = ?`);
    values.push(Array.isArray(raw) ? raw.join("\n") : String(raw));
  }
  if (assignments.length === 0) return;
  assignments.push("updatedAt = CURRENT_TIMESTAMP");
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent SET ${assignments.join(", ")} WHERE id = 1`,
    ...values,
  );
}

export async function getLandingContent(): Promise<LandingContent> {
  // Lecture seule. Les anciens textes du code ne sont réécrits en base que s'ils
  // servent de secours à un champ vide, au moment de l'affichage, pas à chaque visite.
  await seedLandingContentIfMissing();
  const rows = (await prisma.$queryRawUnsafe<LandingRow[]>(
    "SELECT * FROM LandingContent WHERE id = 1 LIMIT 1",
  )) as LandingRow[];
  const row = rows?.[0];
  if (!row) return defaultLandingContent;

  return {
    heroTitle: row.heroTitle || defaultLandingContent.heroTitle,
    heroSubtitle: row.heroSubtitle || defaultLandingContent.heroSubtitle,
    heroIntro: row.heroIntro || defaultLandingContent.heroIntro,
    whyTitle: row.whyTitle || defaultLandingContent.whyTitle,
    whyParagraphs: parseItems(row.whyParagraphs, defaultLandingContent.whyParagraphs),
    formatTitle: row.formatTitle || defaultLandingContent.formatTitle,
    formatText: row.formatText ?? defaultLandingContent.formatText,
    formatItems: parseItems(row.formatItems, defaultLandingContent.formatItems),
    techWomenLabel: row.techWomenLabel || defaultLandingContent.techWomenLabel,
    techWomenTitle: row.techWomenTitle || defaultLandingContent.techWomenTitle,
    techWomenParagraphs: parseItems(
      row.techWomenParagraphs,
      defaultLandingContent.techWomenParagraphs,
    ),
    techWomenCtaLabel: row.techWomenCtaLabel || defaultLandingContent.techWomenCtaLabel,
    offerCollectiveLabel:
      row.offerCollectiveLabel || defaultLandingContent.offerCollectiveLabel,
    offerCollectiveTitle:
      row.offerCollectiveTitle || defaultLandingContent.offerCollectiveTitle,
    offerCollectiveDescription: row.offerCollectiveDescription ?? "",
    offerCollectiveMeta: parseItems(
      row.offerCollectiveMeta,
      defaultLandingContent.offerCollectiveMeta,
    ),
    techWomenOfferImageUrl:
      row.techWomenOfferImageUrl || defaultLandingContent.techWomenOfferImageUrl,
    offerTechLabel: row.offerTechLabel || defaultLandingContent.offerTechLabel,
    offerTechTitle: row.offerTechTitle || defaultLandingContent.offerTechTitle,
    offerTechDescription: row.offerTechDescription ?? "",
    offerTechMeta: parseItems(row.offerTechMeta, defaultLandingContent.offerTechMeta),
    offerIndividualLabel:
      row.offerIndividualLabel || defaultLandingContent.offerIndividualLabel,
    offerIndividualTitle:
      row.offerIndividualTitle || defaultLandingContent.offerIndividualTitle,
    offerIndividualDescription: row.offerIndividualDescription ?? "",
    offerIndividualMeta: parseItems(
      row.offerIndividualMeta,
      defaultLandingContent.offerIndividualMeta,
    ),
    heroImage1Url: row.heroImage1Url?.trim() || defaultLandingContent.heroImage1Url,
    heroImage2Url: row.heroImage2Url?.trim() || defaultLandingContent.heroImage2Url,
    collectiveOfferImageUrl:
      row.collectiveOfferImageUrl || defaultLandingContent.collectiveOfferImageUrl,
    individualOfferImageUrl:
      row.individualOfferImageUrl || defaultLandingContent.individualOfferImageUrl,
    presentielOfferImageUrl:
      row.presentielOfferImageUrl || defaultLandingContent.presentielOfferImageUrl,
    specializationMessage:
      row.specializationMessage || defaultLandingContent.specializationMessage,
    fatigueMessage: row.fatigueMessage || defaultLandingContent.fatigueMessage,
    enterpriseMessage: row.enterpriseMessage || defaultLandingContent.enterpriseMessage,
    outdoorMessage: row.outdoorMessage || defaultLandingContent.outdoorMessage,
    firstSessionOffer: row.firstSessionOffer || defaultLandingContent.firstSessionOffer,
    socialProofTitle: row.socialProofTitle || defaultLandingContent.socialProofTitle,
    socialProofItems: parseItems(row.socialProofItems, defaultLandingContent.socialProofItems),
    chairYogaTitle: row.chairYogaTitle || defaultLandingContent.chairYogaTitle,
    chairYogaText: row.chairYogaText || defaultLandingContent.chairYogaText,
    chairYogaItems: parseItems(row.chairYogaItems, defaultLandingContent.chairYogaItems),
    chairYogaImageUrl:
      row.chairYogaImageUrl?.trim() || defaultLandingContent.chairYogaImageUrl,
    entreprisesHeroTitle:
      row.entreprisesHeroTitle || defaultLandingContent.entreprisesHeroTitle,
    entreprisesHeroText: row.entreprisesHeroText || defaultLandingContent.entreprisesHeroText,
    entreprisesWhyTitle: row.entreprisesWhyTitle || defaultLandingContent.entreprisesWhyTitle,
    entreprisesWhyItems: parseItems(
      row.entreprisesWhyItems,
      defaultLandingContent.entreprisesWhyItems,
    ),
    entreprisesHowTitle: row.entreprisesHowTitle || defaultLandingContent.entreprisesHowTitle,
    entreprisesHowItems: parseItems(
      row.entreprisesHowItems,
      defaultLandingContent.entreprisesHowItems,
    ),
    entreprisesCtaLabel: row.entreprisesCtaLabel || defaultLandingContent.entreprisesCtaLabel,
    ateliersPageTitle: row.ateliersPageTitle || defaultLandingContent.ateliersPageTitle,
    ateliersPageIntro: row.ateliersPageIntro || defaultLandingContent.ateliersPageIntro,
    ateliersWorkshops: row.ateliersWorkshops || defaultLandingContent.ateliersWorkshops,
    ateliersAnnounceText: row.ateliersAnnounceText || defaultLandingContent.ateliersAnnounceText,
    ateliersSignupTitle: row.ateliersSignupTitle || defaultLandingContent.ateliersSignupTitle,
    ateliersSignupButtonLabel:
      row.ateliersSignupButtonLabel || defaultLandingContent.ateliersSignupButtonLabel,
    ateliersBlogTitle: row.ateliersBlogTitle || defaultLandingContent.ateliersBlogTitle,
    ateliersBlogIntro: row.ateliersBlogIntro || defaultLandingContent.ateliersBlogIntro,
    homepageSectionOrder: resolveHomepageSectionOrder(
      parseItems(row.homepageSectionOrder, defaultLandingContent.homepageSectionOrder),
    ),
    reserverCollectiveWeekdays: (() => {
      const days = normalizeLegacyReserverWeekdays(
        parseItems(row.reserverCollectiveWeekdays, []),
      );
      return days.length > 0 ? days : [...DEFAULT_RESERVER_WEEKDAYS.collective];
    })(),
    reserverTechWomenWeekdays: (() => {
      const days = normalizeLegacyReserverWeekdays(
        parseItems(row.reserverTechWomenWeekdays, []),
      );
      return days.length > 0 ? days : [...DEFAULT_RESERVER_WEEKDAYS.techWomen];
    })(),
    reserverIndividualWeekdays: normalizeLegacyReserverWeekdays(
      parseItems(row.reserverIndividualWeekdays, []),
    ),
    reserverTechWomenMatch:
      row.reserverTechWomenMatch || defaultLandingContent.reserverTechWomenMatch,
    teacherBioTitle: row.teacherBioTitle || defaultLandingContent.teacherBioTitle,
    teacherBioText: row.teacherBioText || defaultLandingContent.teacherBioText,
    teacherPhotoUrl: row.teacherPhotoUrl || "",
    practicalInfoTitle: row.practicalInfoTitle || defaultLandingContent.practicalInfoTitle,
    practicalInfoItems: parseItems(row.practicalInfoItems, defaultLandingContent.practicalInfoItems),
    finalCtaTitle: row.finalCtaTitle || defaultLandingContent.finalCtaTitle,
    finalCtaText: row.finalCtaText || defaultLandingContent.finalCtaText,
    finalCtaButtonLabel: row.finalCtaButtonLabel || defaultLandingContent.finalCtaButtonLabel,
    footerAddress: row.footerAddress || defaultLandingContent.footerAddress,
    footerPhone: row.footerPhone || defaultLandingContent.footerPhone,
    footerEmail: row.footerEmail || defaultLandingContent.footerEmail,
    facebookUrl: row.facebookUrl || defaultLandingContent.facebookUrl,
    instagramUrl: row.instagramUrl || defaultLandingContent.instagramUrl,
    tiktokUrl: row.tiktokUrl || defaultLandingContent.tiktokUrl,
    linkedinUrl: row.linkedinUrl || defaultLandingContent.linkedinUrl,
    cgvContent: row.cgvContent || defaultLandingContent.cgvContent,
    cguContent: row.cguContent || defaultLandingContent.cguContent,
    legalNoticeContent: row.legalNoticeContent || defaultLandingContent.legalNoticeContent,
    privacyContent: row.privacyContent || defaultLandingContent.privacyContent,
    offerCollectiveSchedule:
      row.offerCollectiveSchedule || defaultLandingContent.offerCollectiveSchedule,
    offerTechSchedule: row.offerTechSchedule || defaultLandingContent.offerTechSchedule,
    offerIndividualSchedule:
      row.offerIndividualSchedule || defaultLandingContent.offerIndividualSchedule,
    offerCollectiveCredits:
      row.offerCollectiveCredits || defaultLandingContent.offerCollectiveCredits,
    offerTechCredits: row.offerTechCredits || defaultLandingContent.offerTechCredits,
    offerIndividualCredits:
      row.offerIndividualCredits || defaultLandingContent.offerIndividualCredits,
    extraOfferTitle: row.extraOfferTitle || "",
    extraOfferDescription: row.extraOfferDescription || "",
    extraOfferPrice: row.extraOfferPrice || "",
    extraOfferButtonLabel: row.extraOfferButtonLabel || "",
    extraOfferButtonUrl: row.extraOfferButtonUrl || "",
    updatedAt: row.updatedAt || "",
  };
}

export async function updateLandingContentInDb(content: LandingContent) {
  await seedLandingContentIfMissing();
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET heroTitle = ?,
         heroSubtitle = ?,
         heroIntro = ?,
         heroImage1Url = ?,
         heroImage2Url = ?,
         collectiveOfferImageUrl = ?,
         individualOfferImageUrl = ?,
         presentielOfferImageUrl = ?,
         techWomenOfferImageUrl = ?,
         whyTitle = ?,
         whyParagraphs = ?,
         formatTitle = ?,
         formatText = ?,
         formatItems = ?,
         techWomenLabel = ?,
         techWomenTitle = ?,
         techWomenParagraphs = ?,
         techWomenCtaLabel = ?,
         offerCollectiveLabel = ?,
         offerCollectiveTitle = ?,
         offerCollectiveDescription = ?,
         offerCollectiveMeta = ?,
         offerTechLabel = ?,
         offerTechTitle = ?,
         offerTechDescription = ?,
         offerTechMeta = ?,
         offerIndividualLabel = ?,
         offerIndividualTitle = ?,
         offerIndividualDescription = ?,
         offerIndividualMeta = ?,
         specializationMessage = ?,
         fatigueMessage = ?,
         enterpriseMessage = ?,
         outdoorMessage = ?,
         firstSessionOffer = ?,
         socialProofTitle = ?,
         socialProofItems = ?,
         chairYogaTitle = ?,
         chairYogaText = ?,
         chairYogaItems = ?,
         chairYogaImageUrl = ?,
         entreprisesHeroTitle = ?,
         entreprisesHeroText = ?,
         entreprisesWhyTitle = ?,
         entreprisesWhyItems = ?,
         entreprisesHowTitle = ?,
         entreprisesHowItems = ?,
         entreprisesCtaLabel = ?,
         ateliersPageTitle = ?,
         ateliersPageIntro = ?,
         ateliersWorkshops = ?,
         ateliersAnnounceText = ?,
         ateliersSignupTitle = ?,
         ateliersSignupButtonLabel = ?,
         ateliersBlogTitle = ?,
         ateliersBlogIntro = ?,
         homepageSectionOrder = ?,
         reserverCollectiveWeekdays = ?,
         reserverTechWomenWeekdays = ?,
         reserverIndividualWeekdays = ?,
         reserverTechWomenMatch = ?,
         teacherBioTitle = ?,
         teacherBioText = ?,
         teacherPhotoUrl = ?,
         practicalInfoTitle = ?,
         practicalInfoItems = ?,
         finalCtaTitle = ?,
         finalCtaText = ?,
         finalCtaButtonLabel = ?,
         footerAddress = ?,
         footerPhone = ?,
         footerEmail = ?,
         facebookUrl = ?,
         instagramUrl = ?,
         tiktokUrl = ?,
         linkedinUrl = ?,
         cgvContent = ?,
         cguContent = ?,
         legalNoticeContent = ?,
         privacyContent = ?,
         offerCollectiveSchedule = ?,
         offerTechSchedule = ?,
         offerIndividualSchedule = ?,
         offerCollectiveCredits = ?,
         offerTechCredits = ?,
         offerIndividualCredits = ?,
         extraOfferTitle = ?,
         extraOfferDescription = ?,
         extraOfferPrice = ?,
         extraOfferButtonLabel = ?,
         extraOfferButtonUrl = ?,
         updatedAt = CURRENT_TIMESTAMP
     WHERE id = 1`,
    content.heroTitle,
    content.heroSubtitle,
    content.heroIntro,
    content.heroImage1Url,
    content.heroImage2Url,
    content.collectiveOfferImageUrl,
    content.individualOfferImageUrl,
    content.presentielOfferImageUrl,
    content.techWomenOfferImageUrl,
    content.whyTitle,
    content.whyParagraphs.join("\n"),
    content.formatTitle,
    content.formatText,
    content.formatItems.join("\n"),
    content.techWomenLabel,
    content.techWomenTitle,
    content.techWomenParagraphs.join("\n"),
    content.techWomenCtaLabel,
    content.offerCollectiveLabel,
    content.offerCollectiveTitle,
    content.offerCollectiveDescription,
    content.offerCollectiveMeta.join("\n"),
    content.offerTechLabel,
    content.offerTechTitle,
    content.offerTechDescription,
    content.offerTechMeta.join("\n"),
    content.offerIndividualLabel,
    content.offerIndividualTitle,
    content.offerIndividualDescription,
    content.offerIndividualMeta.join("\n"),
    content.specializationMessage,
    content.fatigueMessage,
    content.enterpriseMessage,
    content.outdoorMessage,
    content.firstSessionOffer,
    content.socialProofTitle,
    content.socialProofItems.join("\n"),
    content.chairYogaTitle,
    content.chairYogaText,
    content.chairYogaItems.join("\n"),
    content.chairYogaImageUrl,
    content.entreprisesHeroTitle,
    content.entreprisesHeroText,
    content.entreprisesWhyTitle,
    content.entreprisesWhyItems.join("\n"),
    content.entreprisesHowTitle,
    content.entreprisesHowItems.join("\n"),
    content.entreprisesCtaLabel,
    content.ateliersPageTitle,
    content.ateliersPageIntro,
    content.ateliersWorkshops,
    content.ateliersAnnounceText,
    content.ateliersSignupTitle,
    content.ateliersSignupButtonLabel,
    content.ateliersBlogTitle,
    content.ateliersBlogIntro,
    content.homepageSectionOrder.join("\n"),
    content.reserverCollectiveWeekdays.join("\n"),
    content.reserverTechWomenWeekdays.join("\n"),
    content.reserverIndividualWeekdays.join("\n"),
    content.reserverTechWomenMatch,
    content.teacherBioTitle,
    content.teacherBioText,
    content.teacherPhotoUrl,
    content.practicalInfoTitle,
    content.practicalInfoItems.join("\n"),
    content.finalCtaTitle,
    content.finalCtaText,
    content.finalCtaButtonLabel,
    content.footerAddress,
    content.footerPhone,
    content.footerEmail,
    content.facebookUrl,
    content.instagramUrl,
    content.tiktokUrl,
    content.linkedinUrl,
    content.cgvContent,
    content.cguContent,
    content.legalNoticeContent,
    content.privacyContent,
    content.offerCollectiveSchedule,
    content.offerTechSchedule,
    content.offerIndividualSchedule,
    content.offerCollectiveCredits,
    content.offerTechCredits,
    content.offerIndividualCredits,
    content.extraOfferTitle,
    content.extraOfferDescription,
    content.extraOfferPrice,
    content.extraOfferButtonLabel,
    content.extraOfferButtonUrl,
  );
}
