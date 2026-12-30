export type SeoFields = { title: string; description: string };

export type SiteCopy = {
  seo: Record<string, SeoFields>;
  nav: {
    cours: string;
    ateliers: string;
    entreprise: string;
    apropos: string;
    blog: string;
    connexion: string;
    menu: string;
    fermer: string;
    brandName: string;
  };
  footer: {
    compte: string;
    cours: string;
    cartes: string;
    tarifs: string;
    apropos: string;
    blog: string;
    contact: string;
    mentions: string;
    cgv: string;
    cgu: string;
    privacy: string;
  };
  legal: {
    cgvTitle: string;
    cguTitle: string;
    mentionsTitle: string;
    privacyTitle: string;
  };
  tarifs: {
    pageTitle: string;
    sectionTitle: string;
    intro: string;
    unitTitle: string;
    discoveryLabel: string;
    packsTitle: string;
    packsCollectiveTitle: string;
    packsIndividualTitle: string;
    packsAllTitle: string;
    packsNote: string;
    sectionOrder: string;
    buyPackLabel: string;
    emptyPacks: string;
    paymentTitle: string;
    paymentText: string;
    paymentVat: string;
    cancelTitle: string;
    cancelCollective: string;
    cancelIndividual: string;
    cancelIntro: string;
    cancelCredit: string;
    cancelUnit: string;
    cancelByTeacher: string;
    withdrawalTitle: string;
    withdrawalIntro: string;
    withdrawalUsed: string;
    withdrawalUnit: string;
    withdrawalContact: string;
  };
  pages: Record<string, string>;
  alts: Record<string, string>;
};

export const defaultSiteCopy: SiteCopy = {
  seo: {
    accueil: {
      title: "La pause qui vous fait souffler | YogaOps",
      description:
        "Des séances de mouvement, de respiration et de relâchement pour les femmes derrière un écran, avec un espace pensé pour celles de la tech.",
    },
    cours: {
      title: "Nos cours de yoga - YogaOps",
      description:
        "Découvrez tous nos cours de yoga pour femmes : yoga bien-être, yoga dos, yoga en ligne et sur place. Bienfaits détaillés, tarifs et réservation en ligne.",
    },
    reserver: {
      title: "Cours | YogaOps",
      description:
        "Consultez les prochains créneaux et réservez votre séance de yoga en ligne ou en présentiel.",
    },
    ateliers: {
      title: "Ateliers yoga | YogaOps",
      description: "Ateliers autour du stress, de la charge mentale et des transitions professionnelles.",
    },
    entreprise: {
      title: "Yoga en entreprise pour équipes tech | YogaOps",
      description:
        "Des séances pensées pour les équipes du digital et de la tech afin de réduire la charge mentale et ramener du calme.",
    },
    apropos: {
      title: "À propos de Basma, fondatrice de YogaOps | YogaOps",
      description:
        "Recruteuse IT freelance, certifiée en Hatha, Vinyasa et Nidra : découvrez le parcours de Basma et la naissance de YogaOps.",
    },
    blog: {
      title: "Blog yoga: stress, charge mentale | YogaOps",
      description: "Conseils pratiques pour ralentir, respirer et prendre soin de soi au quotidien.",
    },
    contact: {
      title: "Contact | YogaOps",
      description: "Une question sur les séances, les ateliers ou le yoga en entreprise ? Écrivez à YogaOps.",
    },
    tarifs: {
      title: "Tarifs yoga | YogaOps",
      description: "Prix des séances à l'unité et cartes de crédits YogaOps (collectif et individuel).",
    },
    cgv: {
      title: "Conditions Générales de Vente - YogaOps",
      description: "Conditions générales de vente des séances de yoga YogaOps.",
    },
    cgu: {
      title: "Conditions Générales d'Utilisation - YogaOps",
      description: "Conditions générales d'utilisation du site YogaOps.",
    },
    mentions: {
      title: "Mentions légales - YogaOps",
      description: "Mentions légales du site YogaOps.",
    },
    privacy: {
      title: "Politique de confidentialité - YogaOps",
      description: "Politique de confidentialité et gestion des données personnelles de YogaOps.",
    },
    cartes: {
      title: "Cartes de crédits | YogaOps",
      description: "Cartes de crédits YogaOps : 1 crédit = 1 séance.",
    },
    connexion: {
      title: "Connexion | YogaOps",
      description: "Connectez-vous à votre espace membre YogaOps.",
    },
    inscription: {
      title: "Créer un compte | YogaOps",
      description: "Créez votre compte YogaOps pour réserver une séance ou acheter une carte.",
    },
    compte: {
      title: "Mon compte | YogaOps",
      description: "Espace membre YogaOps : crédits, cartes et réservations.",
    },
  },
  nav: {
    cours: "Cours",
    ateliers: "Ateliers",
    entreprise: "Entreprise",
    apropos: "À propos",
    blog: "Blog",
    connexion: "Connexion",
    menu: "Menu",
    fermer: "Fermer",
    brandName: "YogaOps",
  },
  footer: {
    compte: "Mon compte",
    cours: "Cours",
    cartes: "Cartes de crédits",
    tarifs: "Tarifs et conditions",
    apropos: "Qui suis-je ?",
    blog: "Blog",
    contact: "Contact",
    mentions: "Mentions légales",
    cgv: "CGV",
    cgu: "CGU",
    privacy: "Politique de confidentialité",
  },
  legal: {
    cgvTitle: "Conditions Générales de Vente",
    cguTitle: "Conditions Générales d’Utilisation",
    mentionsTitle: "Mentions légales",
    privacyTitle: "Politique de confidentialité",
  },
  tarifs: {
    pageTitle: "Tarifs et conditions",
    sectionTitle: "Tarifs",
    intro:
      "Séance à l'unité ou carte de crédits. 1 crédit = 1 séance. Chaque carte est personnelle et valable pendant la durée indiquée (1, 3 ou 6 mois à partir de la date d'achat) ; les crédits non utilisés à la fin de la validité sont perdus.",
    unitTitle: "Séance à l'unité",
    discoveryLabel: "Séance découverte (première séance individuelle uniquement) : {discoveryPrice}",
    packsTitle: "Cartes de crédits",
    packsCollectiveTitle: "Cours collectifs (mardi et vendredi)",
    packsIndividualTitle: "Cours individuels",
    packsAllTitle: "Tous les cours",
    sectionOrder: "prices,cancel,withdrawal",
    packsNote:
      "Les cartes de cours collectifs sont valables sur tous les cours collectifs (mardi et vendredi). Les cartes de cours individuels sont valables uniquement pour les cours individuels.",
    buyPackLabel: "Acheter une carte",
    emptyPacks: "Aucune carte disponible pour le moment.",
    paymentTitle: "Paiement",
    paymentText:
      "Le paiement se fait en ligne par carte bancaire (Stripe), au moment de la réservation d'une séance ou de l'achat d'une carte de crédits.",
    paymentVat: "Prix en euros TTC. TVA non applicable, article 293 B du CGI. Voir les CGV pour le détail.",
    cancelTitle: "Annulation",
    cancelCollective:
      "Cours collectifs : annulation possible depuis « Mon compte » jusqu'à {collectiveCancelHours}h avant le cours. Passé ce délai, l'annulation n'est plus possible et la séance est due.",
    cancelIndividual:
      "Cours individuels : annulation ou report possible jusqu'à {individualCancelHours}h avant la séance. Passé ce délai, l'annulation n'est plus possible et la séance est due.",
    cancelIntro: "Si vous annulez dans les délais :",
    cancelCredit: "Séance payée avec un crédit : le crédit est recrédité automatiquement.",
    cancelUnit:
      "Séance payée à l'unité : la séance est recréditée automatiquement sous forme d'un crédit, valable {unitCreditMonths} mois, utilisable sur un autre cours du même type.",
    cancelByTeacher:
      "Si j'annule un cours, votre séance est recréditée ou reportée à une autre date, ou remboursée en totalité si aucun report ne convient.",
    withdrawalTitle: "Rétractation",
    withdrawalIntro:
      "Vous pouvez vous rétracter d'un achat de carte de crédits dans les {withdrawalDays}jours qui suivent l'achat, sans avoir à vous justifier.",
    withdrawalUsed:
      "Lors de l'achat, vous demandez à pouvoir utiliser vos crédits dès maintenant : si vous vous rétractez, les séances déjà utilisées restent dues. Elles sont déduites du remboursement, au prorata du prix de la carte (prix de la carte ÷ nombre de crédits × crédits utilisés). Le reste est remboursé en totalité, sans retenue de frais, par le moyen de paiement utilisé pour l'achat.",
    withdrawalUnit:
      "Une séance à l'unité est réservée pour une date précise : les conditions d'annulation ci-dessus s'appliquent.",
    withdrawalContact: "Pour vous rétracter, contactez-moi par e-mail à {email}.",
  },
  pages: {
    coursTitle: "Nos cours de yoga",
    coursIntro:
      "Des séances pensées pour les femmes actives : réduire le stress, soulager le dos et retrouver de l'énergie. En ligne ou sur place, en solo ou en groupe.",
    coursBookLabel: "Réserver une séance",
    coursTarifsLabel: "Voir les tarifs & cartes",
    coursCollectiveTitle: "Cours collectifs",
    coursIndividualTitle: "Cours individuels (suivi personnalisé)",
    coursCtaTitle: "Prête à commencer ?",
    coursCtaText:
      "Première séance offerte, sans engagement. Choisissez votre créneau et réservez en quelques clics.",
    coursCtaLabel: "Voir les créneaux disponibles",
    coursBenefitsLabel: "Bienfaits",
    coursBookCardLabel: "Réserver",
    blogTitle: "Blog YogaOps",
    blogIntro: "Des conseils simples pour mieux vivre ses journées de travail",
    blogEmpty: "Aucun article publié pour le moment.",
    blogReadLabel: "Lire l'article",
    blogBackLabel: "Retour au blog",
    cartesTitle: "Cartes de crédits",
    cartesIntro:
      "1 crédit = 1 séance. Chaque carte est valable à partir de sa date d'achat, pour la durée indiquée.",
    cartesCollectiveTitle: "Cartes collectives",
    cartesCollectiveInfo: "Valables sur tous les cours collectifs du mardi et du vendredi.",
    cartesIndividualTitle: "Cartes individuelles",
    cartesIndividualInfo: "Valables uniquement pour les cours individuels.",
    cartesPayLabel: "Payer par carte bancaire",
    reserverTitle: "Cours",
    reserverLoginTitle: "Connexion requise pour réserver",
    reserverLoginText: "Créez un compte ou connectez-vous pour payer une séance ou utiliser vos crédits.",
    reserverLoginLabel: "Se connecter",
    reserverSignupLabel: "Créer un compte",
    reserverChooseTitle: "Choisir un cours",
    reserverChooseText: "Sélectionnez un cours pour découvrir les prochaines séances et choisir votre créneau.",
    contactLabel: "Communauté",
    contactTitle: "L'univers YogaOps",
    contactIntro: "Instagram, LinkedIn, Facebook — suivez le quotidien de YogaOps.",
    contactFormTitle: "Contact",
    contactSendLabel: "Envoyer",
    contactThanks: "Merci, votre message a bien été envoyé.",
    contactError: "Merci de remplir tous les champs.",
    ateliersCreditsNote:
      "Un atelier est un rendez-vous unique, avec sa date et son tarif. Les cartes de crédits ne s'appliquent pas aux ateliers.",
    loginEyebrow: "Espace membre",
    loginTitle: "Connexion",
    loginSubmit: "Se connecter",
    loginNoAccount: "Pas encore de compte ?",
    loginCreate: "Créer un compte en 1 minute",
    signupTitle: "Créer mon compte",
    signupHaveAccount: "Déjà inscrite ?",
    signupLogin: "Se connecter",
    whyLabel: "Pourquoi YogaOps",
    benefitsLabel: "Bénéfices",
    testimonialsLabel: "Témoignages",
    aproposLabel: "À propos",
    heroLabel: "YogaOps",
    brandName: "YogaOps",
    contactFormHeading: "Contact",
    contactNamePlaceholder: "Votre nom",
    contactEmailPlaceholder: "Votre email",
    contactMessagePlaceholder: "Votre message",
    socialInstagram: "Instagram",
    socialLinkedin: "LinkedIn",
    socialFacebook: "Facebook",
    ateliersHeading: "Ateliers",
    ateliersThanks: "Merci, vous serez informée en priorité des prochaines dates.",
    ateliersError: "Merci de remplir votre prénom et votre email.",
    ateliersFirstNamePlaceholder: "Votre prénom",
    ateliersEmailPlaceholder: "Votre email",
    ateliersFullLabel: "Complet",
    ateliersSignupSlotLabel: "S'inscrire",
    loginEmailLabel: "Email",
    loginPasswordLabel: "Mot de passe",
    signupEyebrow: "Espace membre",
    compteGreeting: "Bonjour",
    compteTitle: "Mon compte",
    compteCreditsTitle: "Mes crédits",
    compteCoursesTitle: "Mes cours",
    compteUpcomingTitle: "À venir",
    compteHistoryTitle: "Historique",
    compteEmptyUpcoming: "Pas de réservation à venir.",
    compteEmptyHistory: "Aucun cours passé pour le moment.",
    compteViewCards: "Voir mes cartes",
    compteBook: "Réserver une séance",
    compteBuyCard: "Acheter une carte",
    compteNoActiveCard: "Aucune carte active.",
    memberNavDashboard: "Tableau de bord",
    memberNavCards: "Mes cartes",
    memberNavBook: "Réserver",
    memberNavProfile: "Mon profil",
    memberLogout: "Se déconnecter",
    profileTitle: "Mon profil",
    cartesBoughtTitle: "Cartes déjà achetées",
    cartesLoginToSee: "Se connecter pour voir mes cartes",
    cartesEmptyOwned: "Vous n'avez pas encore de carte.",
    cartesEmptyCategory: "Aucune carte disponible pour le moment.",
    reserverBackAccount: "← Retour au tableau de bord",
    reserverProfileTitle: "Complétez votre profil",
    reserverProfileText: "Le prénom et le nom sont nécessaires avant une réservation.",
    reserverProfileLabel: "Compléter mon profil",
    reserverOfferTitle: "Offre choisie",
    reserverChangeOffer: "Changer d'offre",
    reserverSlotsTitle: "Créneaux",
    reserverChooseDate: "Choisir une date",
    reserverChooseSlot: "Choisir ce créneau",
    reserverSelectedSlot: "Créneau sélectionné — continuer",
    reserverWhatsappLabel: "Choisir mon créneau sur WhatsApp",
    coursOnlineLabel: "En ligne",
    coursPresentielLabel: "Présentiel",
    coursIndividualCapacity: "Individuel",
    coursPerSession: "/ séance",
  },
  alts: {
    hero: "Femme active en posture de yoga douce",
    collective: "Séances collectives de yoga en ligne",
    collectiveReserver: "Cours de yoga collectif en ligne",
    techWomen: "Cours collectif du vendredi en ligne",
    individual: "Accompagnement individuel en yoga",
    teacher: "Basma, fondatrice de YogaOps",
    entreprise: "Yoga en entreprise pour équipes tech",
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function mergeCopy<T>(defaults: T, saved: unknown): T {
  if (typeof defaults === "string") {
    return (typeof saved === "string" && saved.trim() ? saved : defaults) as T;
  }
  if (!isPlainObject(defaults)) return defaults;
  const source = isPlainObject(saved) ? saved : {};
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(defaults)) {
    next[key] = mergeCopy(value, source[key]);
  }
  return next as T;
}

export function parseSiteCopy(raw: string | null | undefined): SiteCopy {
  if (!raw?.trim()) return defaultSiteCopy;
  try {
    return mergeCopy(defaultSiteCopy, JSON.parse(raw));
  } catch {
    return defaultSiteCopy;
  }
}

export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{([a-zA-Z0-9]+)\}/g, (_, key: string) =>
    values[key] === undefined ? `{${key}}` : String(values[key]),
  );
}
