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

const CGV_TEMPLATE = `Conditions générales de vente (CGV)

Article 1 – Le prestataire
Les présentes conditions générales de vente (CGV) sont proposées par YogaOps, BIGANE, Autoentrepreneur , 99251563500017, joignable à basma@yogaops.fr et au 07 60 44 13 72 (ci-après « YogaOps »).

Article 2 – Objet et champ d’application
Les CGV s’appliquent à toute commande de séances de yoga, de cartes de crédits et d’ateliers passée sur yogaops.fr ou directement auprès de YogaOps par un client consommateur. Elles sont communiquées avant toute commande. En validant sa commande, le client reconnaît les avoir lues et acceptées. Les prestations pour les entreprises sont régies par l’article 14.

Article 3 – Les services proposés
Cours collectifs en ligne : le mardi (femmes qui travaillent derrière un écran) et le vendredi (femmes de la tech), de 12h20 à 13h, durée 40 minutes, 4 places maximum par séance.
Cours individuel : séance d’1 heure, en ligne, sur réservation, avec un créneau fixé ensemble par WhatsApp.
Ateliers : thématiques annoncées sur le site, avec leurs dates, leur lieu et leur prix.
Les séances sont des séances de yoga doux (mouvement, respiration, relâchement). Elles ne constituent ni un acte médical ni une thérapie.

Article 4 – Prix
Les prix sont indiqués en euros, toutes taxes comprises « TVA non applicable, article 293 B du CGI ».  Les prix en vigueur sont ceux affichés sur le site au moment de la commande (pages Tarifs et Réserver).

Article 5 – Compte client et réservation
Pour réserver ou acheter une carte, le client crée un compte avec une adresse e-mail valide et des informations exactes. Il est responsable de la confidentialité de ses identifiants. La réservation est confirmée par un e-mail une fois le paiement effectué (ou le crédit débité).
Pour le cours individuel, la réservation devient définitive après accord sur un créneau par WhatsApp et paiement.

Article 6 – Paiement
Le paiement s’effectue en ligne par carte bancaire, au moment de la réservation d’une séance ou de l’achat d’une carte, via le prestataire de paiement sécurisé Stripe. YogaOps n’a pas accès aux numéros complets de carte bancaire. Une facture ou un reçu est envoyé par e-mail.

Article 7 – Cartes de crédits
1 crédit = 1 séance. Les cartes proposées sont :
•	Cours collectifs : 4 séances, 52 €, valable 1 mois ; 8 séances, 96 €, valable 3 mois ; 16 séances, 176 €, valable 6 mois.
•	Cours individuels : 3 séances, 90 €, valable 3 mois ; 5 séances, 150 €, valable 6 mois.
Les crédits d’une carte de cours collectifs sont utilisables sur tous les cours collectifs (mardi et vendredi). Les crédits d’une carte de cours individuels sont utilisables uniquement pour les cours individuels.
La durée de validité court à partir de la date d’achat. La carte est personnelle, non cessible, non échangeable et non remboursable, sous réserve de l’article 10. Les crédits non utilisés à l’expiration de la carte sont perdus. 
La séance découverte (15 €) est réservée à la première séance individuelle d’une cliente (une seule fois par personne).

Article 8 – Annulation, report et absence par le client
Cours collectifs : annulation possible depuis le compte client jusqu’à 24 h avant le début du cours. Passé ce délai, l’annulation n’est plus possible : la séance (ou le crédit) est due, y compris en cas d’absence.
Cours individuels : annulation ou report possible jusqu’à 48 h avant la séance, depuis le compte client ou par WhatsApp. Passé ce délai, l’annulation n’est plus possible : la séance est due, y compris en cas d’absence.

Ce que le client récupère en cas d’annulation dans les délais :
Séance réglée par	Ce qui est restitué
Un crédit de carte	Le crédit est recrédité automatiquement sur la carte, avec sa date de validité d’origine.
Un paiement à l’unité (cours collectif, cours individuel ou séance découverte) Un crédit du même type est créé automatiquement sur le compte client, utilisable pendant 3 mois à partir de l’annulation. Il n’y a pas de remboursement en argent.

Le crédit créé à l’annulation d’une séance payée à l’unité permet de réserver une autre séance du même type. Il n’est ni remboursable ni cessible et il est perdu s’il n’est pas utilisé avant la fin de sa durée de validité. Aucun frais n’est retenu. Ces conditions sont indiquées avant le paiement.
Un retard ne donne droit ni à un report, ni à un remboursement : la séance se termine à l’heure prévue.

Article 9 – Annulation ou modification par YogaOps
YogaOps peut annuler ou déplacer une séance (maladie, impératif technique ...). Le client est prévenu par e-mail ou par message. La séance est alors recréditée automatiquement ou reportée à une autre date au choix du client. Si aucun report ne convient, elle est remboursée intégralement, sans retenue de frais bancaires, par le même moyen de paiement.

Article 10 – Droit de rétractation
Séances sur un créneau déterminé (cours collectif ou individuel réservé à une date et une heure précises) : conformément à l’article L221-28 12° du Code de la consommation, le droit de rétractation ne s’applique pas aux activités de loisirs fournies à une date ou à une période déterminée. Le client en est informé avant de payer. Les conditions d’annulation de l’article 8 s’appliquent.

Cartes de crédits : le client dispose d’un délai de 14 jours à compter de l’achat pour se rétracter, sans justification (articles L221-18 et suivants du Code de la consommation). Pour l’exercer, il envoie une demande claire à basma@yogaops.fr (il peut utiliser le formulaire en annexe). Si le client a demandé expressément à utiliser des crédits avant la fin de ce délai, il règle un montant proportionnel aux séances déjà utilisées (prix de la carte divisé par le nombre de crédits, multiplié par les crédits utilisés). Le remboursement intervient au plus tard 14 jours après la demande, par le même moyen de paiement. Aucun frais bancaire n’est retenu au titre de la rétractation.
Case à cocher prévue sur le site lors de l’achat d’une carte : « Je demande à pouvoir utiliser mes crédits dès maintenant et je reconnais que, si je me rétracte, je devrai régler les séances déjà utilisées. »

Article 11 – Déroulement des séances
Les séances en ligne ont lieu en visioconférence sur Zoom. Le lien de connexion est envoyé par e-mail après la réservation. Le client prévoit une connexion internet correcte, un espace dégagé et une tenue confortable. La caméra est recommandée pour permettre à l’enseignante de guider les mouvements.
Il est interdit d’enregistrer, de filmer, de photographier ou de diffuser les séances, de même que de partager le lien de connexion avec des tiers.

Article 12 – Santé et responsabilité
Le client déclare être en état de santé compatible avec une pratique de yoga. Il informe l'enseignante avant la séance de toute blessure, grossesse ou contre-indication, et prend l’avis de son médecin en cas de doute. Il pratique sous sa propre responsabilité, à son rythme, en respectant ses limites. Il peut s’arrêter à tout moment.
YogaOps s’engage à dispenser les séances avec soin et à adapter ses propositions. 
Les présentes dispositions ne constituent pas une décharge de responsabilité de YogaOps en cas de faute qui lui serait imputable.
YogaOps est couverte par une assurance responsabilité civile professionnelle : 4973786904, PACIFICA.

Article 13 – Garanties légales
Le client consommateur bénéficie des garanties légales prévues par le Code de la consommation. Les présentes CGV ne les remplacent pas.

Article 14 – Prestations pour les entreprises
Les prestations pour les équipes en entreprise (séances ponctuelles ou programmes, en ligne ou sur site) font l’objet d’un devis. Le devis précise le format, la date, la durée, le nombre de participants, le lieu et le prix. Il est valable 30 jours. Il est accepté par retour signé ou par e-mail portant la mention « Bon pour accord ». Sauf mention contraire, le paiement intervient à 30 jours date de facture. En cas de retard de paiement, des pénalités de retard égales à trois fois le taux d'intérêt légal sont exigibles dès le lendemain de la date d'échéance, sans rappel nécessaire, ainsi qu'une indemnité forfaitaire de 40 € pour frais de recouvrement. Une séance annulée par l’entreprise moins de 48 h avant son début est due.

Article 15 – Données personnelles
Les données sont traitées conformément à la Politique de confidentialité, accessible sur le site.

Article 16 – Propriété intellectuelle
Les contenus des séances et du site restent la propriété de YogaOps. Le client bénéficie d’un droit d’usage personnel et non commercial.

Article 17 – Médiation de la consommation
En cas de litige, le client contacte d’abord YogaOps à basma@yogaops.fr. Si aucune solution n’est trouvée, il peut recourir gratuitement au médiateur de la consommation : [À COMPLÉTER : nom, adresse postale et site du médiateur auquel YogaOps adhère. La médiation est obligatoire pour les professionnels qui vendent à des consommateurs.]

Article 18 – Droit applicable et tribunaux
Les CGV sont soumises au droit français. En cas de litige non résolu, les tribunaux compétents sont déterminés selon les règles de droit commun applicables aux consommateurs.

Article 19 – Modification des CGV
YogaOps peut modifier les CGV. Les CGV applicables sont celles en vigueur à la date de la commande.

Annexe – Modèle de formulaire de rétractation (cartes de crédits)
À envoyer à basma@yogaops.fr :
« Je vous notifie par la présente ma rétractation du contrat portant sur l’achat de la carte suivante : [carte]. Commandée le : [date]. Nom : [nom]. Adresse e-mail : [e-mail]. Date : [date]. »`;

const CGU_TEMPLATE = `Article 1 – Objet
Les présentes CGU définissent les règles d’utilisation du site yogaops.fr (consultation, création de compte, réservation, achat de cartes). Utiliser le site implique l’acceptation des CGU. Les achats sont régis par les CGV.

Article 2 – Accès au site
Le site est accessible gratuitement, hors frais de connexion. YogaOps peut suspendre ou limiter l’accès pour maintenance ou mise à jour, sans que cela ouvre droit à indemnité. YogaOps ne garantit pas une disponibilité continue.

Article 3 – Compte client
La création de compte est réservée aux personnes majeures. Le client fournit des informations exactes et les met à jour. Il garde ses identifiants confidentiels et prévient YogaOps en cas d’usage non autorisé. Un compte est personnel et ne peut pas être cédé. Le compte client permet d’annuler une réservation dans les délais prévus par les CGV ; passé ce délai (24 h avant un cours collectif, 48 h avant un cours individuel, voir les [CGV](/cgv)), l’annulation n’est plus possible.

Article 4 – Utilisation correcte
Le client s’engage à ne pas perturber le fonctionnement du site, à ne pas tenter d’accéder à des données qui ne sont pas les siennes et à ne pas utiliser le site à des fins commerciales ou publicitaires non autorisées. YogaOps peut suspendre ou supprimer un compte en cas de manquement, après information du client.

Article 5 – Contenus et propriété intellectuelle
Les contenus du site sont protégés (voir les Mentions légales). Toute extraction ou réutilisation sans autorisation est interdite.

Article 6 – Responsabilité
YogaOps met en œuvre les moyens raisonnables pour assurer le bon fonctionnement du site, sans pouvoir garantir l’absence totale d’erreur ou d’interruption. Le client est responsable de son matériel de connexion et de la protection de ses données. Les informations du blog sont données à titre informatif et ne remplacent pas un avis médical.

Article 7 – Données personnelles
Pour le détail du traitement de vos données, consultez notre [politique de confidentialité](/politique-de-confidentialite).

Article 8 – Modification et droit applicable
YogaOps peut modifier les CGU ; la version en ligne est la seule applicable. Droit français.`;

const LEGAL_NOTICE_TEMPLATE = `1. Éditeur du site
Le site yogaops.fr est édité par :
Dénomination : BIGANE Basma auto entrepreneuse
Statut : micro-entreprise 
SIRET : 99251563500017
Adresse :  40 -52 rue Paul Cézanne Carrières-sous-Poissy (78955)
Téléphone : 07 60 44 13 72
E-mail : basma@yogaops.fr
TVA : « TVA non applicable, article 293 B du CGI » 
Directrice de la publication
Basma BIGANE 

2. Hébergeur du site
[À COMPLÉTER : nom, adresse postale et téléphone de l’hébergeur]

3. Propriété intellectuelle
L’ensemble des contenus du site (textes, photographies, illustrations, logo, vidéos, structure) est protégé par le droit de la propriété intellectuelle et appartient à YogaOps ou à ses partenaires. Toute reproduction, représentation ou adaptation, totale ou partielle, sans autorisation écrite préalable, est interdite. Crédits photos : [À COMPLÉTER].

4. Données personnelles et cookies
Le traitement des données personnelles est décrit dans la Politique de confidentialité, accessible depuis le site.

5. Liens hypertextes
Les liens vers d’autres sites (Instagram, LinkedIn, Facebook) sont fournis à titre d’information. YogaOps n’est pas responsable de leur contenu. Les liens vers yogaops.fr sont autorisés ; YogaOps peut demander leur retrait.

6. Droit applicable
Le site est soumis au droit français.`;

const PRIVACY_TEMPLATE = `Qui est responsable de vos données ?
YogaOps, Basma BIGANE , basma@yogaops.fr.

Quelles données sont collectées ?
•	À la création de compte et à la réservation : nom, prénom, adresse e-mail, numéro de téléphone (pour WhatsApp, en cas de cours individuel).
•	Historique des réservations, des crédits et des achats.
•	Messages envoyés via le formulaire de contact ou par WhatsApp.
•	Paiement : géré par Stripe (qui peut traiter certaines données hors de l’Union européenne avec les garanties prévues par le RGPD). YogaOps ne conserve pas les numéros de carte bancaire.
•	Données de santé : YogaOps n’en demande pas systématiquement. Si vous en communiquez pour adapter une séance (blessure, grossesse), elles restent confidentielles et ne sont utilisées que pour cet usage.

Pourquoi et sur quelle base légale ?
•	Gérer votre compte, vos réservations et vos paiements : exécution du contrat.
•	Répondre à vos messages : exécution de mesures précontractuelles ou intérêt légitime.
•	Envoyer des informations sur les séances et ateliers : votre consentement ou, pour les clientes, l’intérêt légitime (désinscription possible à tout moment).
•	Respecter les obligations comptables et légales : obligation légale.

Qui reçoit vos données ?
Seuls YogaOps et ses prestataires techniques, dans la limite de leurs missions : hébergeur du site, prestataire de paiement, outil de visioconférence, outil d’envoi d’e-mails . Aucune vente de données.

Combien de temps ?
•	Compte et historique : pendant la relation commerciale, puis 3 ans après le dernier contact.
•	Factures et pièces comptables : 10 ans (obligation légale).
•	Messages de contact : 3 ans maximum.

Vos droits
Vous pouvez demander l’accès, la rectification, l’effacement, la limitation, la portabilité de vos données et vous opposer à leur traitement, en écrivant à basma@yogaops.fr. Une réponse est donnée dans un délai d’un mois. Vous pouvez aussi introduire une réclamation auprès de la CNIL (cnil.fr).

Cookies
[À COMPLÉTER avec le développeur : liste des cookies réellement utilisés.] Les cookies strictement nécessaires (connexion au compte, panier, sécurité) ne demandent pas de consentement. Les cookies de mesure d’audience ou de publicité sont déposés uniquement après votre accord, via le bandeau cookies. Vous pouvez les refuser ou les supprimer à tout moment dans les paramètres de votre navigateur.`;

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
  siteCopyJson: string;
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
    "Yoga en ligne pour femmes qui travaillent derrière un écran & les femmes qui travaillent dans la tech.",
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
  whyTitle: "Votre journée avance. Votre corps, lui, attend toujours sa pause.",
  whyParagraphs: [
    "Réunions, messages, tickets, deadlines. Vous enchaînez, et le déjeuner devient souvent le seul vrai break — quand il a lieu.",
    "Pendant ce temps, le corps encaisse : nuque et épaules crispées, dos fatigué, hanches raides, respiration courte, et cette sensation de ne jamais vraiment décrocher.",
    "YogaOps a été pensé pour ça : une pause simple, accessible et efficace, entre midi et deux.",
    "Pas besoin d'être sportive. Pas besoin d'être souple. Juste quelques minutes pour relâcher la pression et remettre le corps en mouvement.",
  ],
  formatTitle: "Nos cours",
  formatText: "Des séances adaptées à votre rythme & à votre emploi du temps : Mobilité douce, yoga sur chaise , Hatha , flow ...",
  formatItems: [
    "Cours en ligne",
    "Petits groupes",
    "Accompagnement individuel",
    "Yoga en entreprise sur demande",
  ],
  techWomenLabel: "Femmes de la tech",
  techWomenTitle: "Un espace rien qu'à vous",
  techWomenParagraphs: [
    "Dev, BA, PM, data, freelances IT… Dans la tech, on encaisse souvent une couche en plus : des environnements majoritairement masculins, une charge mentale liée à la disponibilité permanente, et ce sentiment de devoir sans cesse prouver sa légitimité.",
    "Ici, pas besoin de justifier votre pause. Un créneau, un espace, pensés pour vous — entre femmes qui vivent le même quotidien.",
  ],
  techWomenCtaLabel: "Réserver le cours du vendredi",
  offerCollectiveLabel: "Séances collectives — en ligne",
  offerCollectiveTitle: "Pour les femmes qui travaillent derrière un écran.",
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
  offerTechTitle: "Pour les femmes qui travaillent dans la tech.",
  offerTechDescription: "",
  offerTechMeta: [
    "Vendredi midi",
    "En ligne",
    "5 personnes max",
    "Première séance offerte",
    "Séance à l'unité : 12 €",
  ],
  offerIndividualLabel: "Accompagnement individuel",
  offerIndividualTitle: "Une séance rien que pour vous !",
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
  firstSessionOffer: "Sans engagement",
  socialProofTitle: "Elles en parlent mieux que moi",
  socialProofItems: [
    "Super cours ! Basma explique très bien les mouvements, c'est facile à suivre et très relaxant. Je recommande. Julia (Senior HR Specialist)",
    "Chaque séance est adaptée à mes besoins. J'en ressors plus détendue et apaisée. Maha (Consultante IT)",
    "Une belle parenthèse pendant ma pause déjeuner, pour se recentrer, relâcher les tensions et repartir pleine d'énergie. Merci pour ce moment ! Alison (Staffing Manager)",
    "Basma prend toujours le temps d'expliquer chaque mouvement avec clarté et bienveillance. Son énergie apaisante crée une vraie parenthèse de calme. Un vrai plaisir de suivre ses séances ! Katherine (Digital Talent Acquisition Business Partner)",
    "Les séances sont devenues une véritable parenthèse de calme et de bien-être dans mes journées. A.B (Consultante IT)",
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
    "Le quotidien professionnel de chaque entreprise est rythmé par des défis, des objectifs et des responsabilités. YogaOps accompagne les organisations en proposant des séances de yoga sur chaise, de mouvement et de respiration, directement intégrées à la journée de travail, en ligne ou sur site.",
  entreprisesWhyTitle: "Pourquoi le proposer à vos équipes",
  entreprisesWhyItems: [
    "Prévenir les tensions liées à la sédentarité et au travail prolongé sur écran.",
    "Favoriser le bien-être et la détente tout au long de la journée.",
    "Améliorer la qualité de vie au travail (QVCT) grâce à des pauses actives accessibles.",
    "Renforcer votre démarche RSE en plaçant l'humain au cœur de vos engagements.",
    "Valoriser votre marque employeur avec une attention concrète portée aux collaborateurs.",
    "Faciliter la participation de tous : sans niveau requis, sans matériel et sans organisation complexe",
  ],
  entreprisesHowTitle: "Comment intégrer YogaOps à votre entreprise ?",
  entreprisesHowItems: [
    "Durée : séances de 30 à 40 minutes.",
    "Format : en ligne partout en France ou en présentiel dans les Yvelines (78).",
    "Fréquence : séances ponctuelles ou programmes sur plusieurs semaines.",
    "Accessibilité : des séances adaptées au niveau et au rythme de vos équipes, sans expérience préalable requise.",
  ],
  entreprisesCtaLabel: "Demander un devis",
  ateliersPageTitle: "Des temps forts autour de ce qui pèse le plus dans votre quotidien",
  ateliersPageIntro:
    "Au-delà des séances régulières, les ateliers YogaOps prennent le temps d'aller plus loin sur une thématique précise.",
  ateliersWorkshops: serializeWorkshopItems(defaultWorkshopItems),
  ateliersAnnounceText:
    "Les prochains ateliers, dates et lieux, seront annoncés très prochainement. Envie d'être prévenue en priorité ?",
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
    "Je suis Basma, recruteuse freelance et professeure de yoga, certifiée en Hatha, Vinyasa et Nidra, et formée au mouvement, à la respiration et au relâchement.\n\nJ'ai passé plusieurs années dans le recrutement tech, au rythme des écrans, des réunions et des entretiens qui s'enchaînent. Des journées intenses, une charge mentale importante et peu de place pour souffler.\n\nC'est le mouvement et la respiration qui m'ont appris à retrouver des moments de pause, même au cœur des journées les plus chargées.\n\nEn partageant cette expérience autour de moi, j'ai réalisé que beaucoup de femmes, notamment dans les secteurs du digital et de la tech, ressentaient ce même besoin.\n\nC'est de ce constat qu'est né YogaOps : rendre le mouvement et le bien-être accessibles au quotidien professionnel, sans avoir à bouleverser nos habitudes de travail.",
  practicalInfoTitle: "Ce que vous ressentez après une séance",
  practicalInfoItems: [
    "Nuque, épaules et dos relâchés",
    "Une mobilité retrouvée après plusieurs heures assise",
    "Une respiration plus ample, plus calme",
    "La pression de la matinée qui redescend",
    "Le reste de la journée abordé avec plus d'énergie et de clarté",
    "L'écran quitté avec un corps plus léger",
  ],
  finalCtaTitle: "Votre corps a besoin d’une vraie pause.",
  finalCtaText: "Bouger, respirer, relâcher les tensions et continuer votre journée avec plus de confort.",
  finalCtaButtonLabel: "Réserver ma séance",
  footerAddress: "Carrières-sous-Poissy",
  footerPhone: "07 60 44 13 72",
  footerEmail: "basma@yogaops.fr",
  facebookUrl: "https://www.facebook.com/profile.php?id=61575038380799",
  instagramUrl: "https://www.instagram.com/basma_okl/",
  tiktokUrl: "https://www.tiktok.com/",
  linkedinUrl: "https://www.linkedin.com/company/yogaops/",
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
  offerCollectiveCredits: "Cartes de crédits disponibles",
  offerTechCredits: "Cartes de crédits disponibles",
  offerIndividualCredits: "Cartes de crédits disponibles",
  extraOfferTitle: "",
  extraOfferDescription: "",
  extraOfferPrice: "",
  extraOfferButtonLabel: "",
  extraOfferButtonUrl: "",
  siteCopyJson: "",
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
    "siteCopyJson",
    "tarifsCopyJson",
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
  siteCopyJson: string;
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
  "siteCopyJson",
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

const CGU_ARTICLE_3_OLD =
  "Le compte client permet d’annuler une réservation dans les délais prévus par les CGV ; passé ce délai, l’annulation n’est plus possible.";
const CGU_ARTICLE_3_NEW =
  "Le compte client permet d’annuler une réservation dans les délais prévus par les CGV ; passé ce délai (24 h avant un cours collectif, 48 h avant un cours individuel, voir les [CGV](/cgv)), l’annulation n’est plus possible.";
const CGU_ARTICLE_7_OLD = "Voir la Politique de confidentialité (partie 2 de ce document).";
const CGU_ARTICLE_7_NEW =
  "Pour le détail du traitement de vos données, consultez notre [politique de confidentialité](/politique-de-confidentialite).";

/** Met à jour seulement les deux phrases CGU encore identiques au texte publié. */
async function applyPublishedCguFixes(cguContent: string): Promise<string> {
  if (!cguContent.includes(CGU_ARTICLE_3_OLD) && !cguContent.includes(CGU_ARTICLE_7_OLD)) {
    return cguContent;
  }
  const next = cguContent.replace(CGU_ARTICLE_3_OLD, CGU_ARTICLE_3_NEW).replace(CGU_ARTICLE_7_OLD, CGU_ARTICLE_7_NEW);
  try {
    await prisma.$executeRawUnsafe(
      "UPDATE LandingContent SET cguContent = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = 1",
      next,
    );
  } catch {
    // La page publique affiche quand même les deux phrases corrigées.
  }
  return next;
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
  if (row.cguContent) {
    row.cguContent = await applyPublishedCguFixes(row.cguContent);
  }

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
    siteCopyJson: row.siteCopyJson || "",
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
