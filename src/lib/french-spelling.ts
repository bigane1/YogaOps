/**
 * Corrections orthographiques du français (accents, apostrophes) pour les textes du site.
 *
 * Sert à corriger les textes déjà enregistrés en base (contenu des pages) : les anciens
 * textes avaient été saisis sans accents. Seuls des mots sans ambiguïté sont corrigés.
 */

/** Mot sans accent → mot correct. Les variantes en majuscule initiale sont gérées automatiquement. */
const WORD_FIXES: Record<string, string> = {
  // réserv-
  reserver: "réserver",
  reservez: "réservez",
  reservation: "réservation",
  reservations: "réservations",
  // séance, créneau
  seance: "séance",
  seances: "séances",
  creneau: "créneau",
  creneaux: "créneaux",
  // lieux / formats
  presentiel: "présentiel",
  presentielle: "présentielle",
  presentes: "présentes",
  carrieres: "carrières",
  // verbes en -er / -ir / -re
  creer: "créer",
  gerer: "gérer",
  etre: "être",
  ecrire: "écrire",
  reduire: "réduire",
  integrer: "intégrer",
  deconnecter: "déconnecter",
  detendre: "détendre",
  reconnaitre: "reconnaître",
  reussir: "réussir",
  verifier: "vérifier",
  acceder: "accéder",
  completer: "compléter",
  entrainer: "entraîner",
  prevenir: "prévenir",
  ameliorer: "améliorer",
  relacher: "relâcher",
  decouvrir: "découvrir",
  // conjugués
  reessayez: "réessayez",
  verifiez: "vérifiez",
  deployez: "déployez",
  reconnait: "reconnaît",
  enchainent: "enchaînent",
  regissent: "régissent",
  arrete: "arrête",
  pese: "pèse",
  // noms
  prenom: "prénom",
  telephone: "téléphone",
  ecran: "écran",
  ecrans: "écrans",
  equilibre: "équilibre",
  equipe: "équipe",
  equipes: "équipes",
  energie: "énergie",
  clarte: "clarté",
  qualite: "qualité",
  capacite: "capacité",
  mobilite: "mobilité",
  priorite: "priorité",
  activite: "activité",
  sante: "santé",
  duree: "durée",
  periode: "période",
  periodes: "périodes",
  journee: "journée",
  journees: "journées",
  matinee: "matinée",
  annees: "années",
  idee: "idée",
  etat: "état",
  acces: "accès",
  francais: "français",
  donnees: "données",
  coordonnees: "coordonnées",
  difficultes: "difficultés",
  disponibilite: "disponibilité",
  disponibilites: "disponibilités",
  responsabilite: "responsabilité",
  responsabilites: "responsabilités",
  legitimite: "légitimité",
  propriete: "propriété",
  sedentarite: "sédentarité",
  tonicite: "tonicité",
  maternite: "maternité",
  intensite: "intensité",
  finalites: "finalités",
  recuperation: "récupération",
  amelioration: "amélioration",
  detente: "détente",
  decalage: "décalage",
  cloture: "clôture",
  reunions: "réunions",
  machoire: "mâchoire",
  remontees: "remontées",
  epaules: "épaules",
  methodes: "méthodes",
  systemes: "systèmes",
  representation: "représentation",
  mediation: "médiation",
  mediateur: "médiateur",
  editeur: "éditeur",
  hebergement: "hébergement",
  hebergeur: "hébergeur",
  benefices: "bénéfices",
  temoignage: "témoignage",
  temoignages: "témoignages",
  experience: "expérience",
  experiences: "expériences",
  reseau: "réseau",
  metier: "métier",
  metiers: "métiers",
  specialisation: "spécialisation",
  parenthese: "parenthèse",
  oeuvre: "œuvre",
  // adjectifs / participes
  premiere: "première",
  derniere: "dernière",
  entiere: "entière",
  particuliere: "particulière",
  particulierement: "particulièrement",
  reguliere: "régulière",
  regulieres: "régulières",
  thematique: "thématique",
  pedagogique: "pédagogique",
  specifique: "spécifique",
  specifiquement: "spécifiquement",
  necessaire: "nécessaire",
  necessaires: "nécessaires",
  generales: "générales",
  legale: "légale",
  legales: "légales",
  prealable: "préalable",
  precise: "précise",
  precisement: "précisément",
  sincerement: "sincèrement",
  reellement: "réellement",
  realistes: "réalistes",
  conformement: "conformément",
  definitive: "définitive",
  prete: "prête",
  pret: "prêt",
  meme: "même",
  memes: "mêmes",
  tres: "très",
  apres: "après",
  bientot: "bientôt",
  decouverte: "découverte",
  certifiee: "certifiée",
  confirmee: "confirmée",
  expiree: "expirée",
  exportees: "exportées",
  informee: "informée",
  prevenue: "prévenue",
  pensee: "pensée",
  pensees: "pensées",
  adaptee: "adaptée",
  adaptees: "adaptées",
  ancree: "ancrée",
  formee: "formée",
  chargee: "chargée",
  renouvelee: "renouvelée",
  ajoutee: "ajoutée",
  affichee: "affichée",
  effectuee: "effectuée",
  liee: "liée",
  liees: "liées",
  associees: "associées",
  proposee: "proposée",
  proposees: "proposées",
  decrites: "décrites",
  publiee: "publiée",
  autorisee: "autorisée",
  engagee: "engagée",
  bloquee: "bloquée",
  ecrite: "écrite",
  separes: "séparés",
  recue: "reçue",
  vecues: "vécues",
  concues: "conçues",
  securisees: "sécurisées",
  collectees: "collectées",
  utilisees: "utilisées",
  conservees: "conservées",
  actualisees: "actualisées",
  integrees: "intégrées",
  annulees: "annulées",
  envoye: "envoyé",
  realise: "réalisé",
  protege: "protégé",
  proteges: "protégés",
  reserve: "réserve",
  reserves: "réserves",
  cohesion: "cohésion",
  execution: "exécution",
  resolution: "résolution",
  repondre: "répondre",
  incomplete: "incomplète",
  evenement: "événement",
  evenements: "événements",
  probleme: "problème",
  problemes: "problèmes",
  systeme: "système",
  numero: "numéro",
  creation: "création",
  reponse: "réponse",
  unite: "unité",
  unites: "unités",
  deconnexion: "déconnexion",
  relachement: "relâchement",
  maniere: "manière",
  etais: "étais",
  chaine: "chaîne",
  // connecteurs
  deja: "déjà",
  // « au-delà » : traité séparément (voir fixApostrophesAndPrepositions)
};

const WORD_PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}_])(${Object.keys(WORD_FIXES).join("|")})(?![\\p{L}\\p{N}_])`,
  "giu",
);

function matchCase(original: string, fixed: string): string {
  if (original.length > 1 && original === original.toUpperCase()) return fixed.toUpperCase();
  if (original[0] !== original[0].toLowerCase()) {
    return fixed[0].toUpperCase() + fixed.slice(1);
  }
  return fixed;
}

/** Lettres isolées qui sont en réalité des élisions (d'une, l'équilibre, j'ai, qu'il…). */
const ELISION_PATTERN = /(?<![\p{L}\p{N}_'’-])(qu|jusqu|lorsqu|puisqu|[dljmnstc]) (?=[aeiouyhàâäéèêëîïôöùûüœ])/giu;

/** Corrige les accents et les apostrophes manquantes d'un texte français. */
export function fixFrenchAccents(input: string): string {
  // Les « \n » littéraux (code source) ne doivent pas être pris pour la lettre « n ».
  const text = fixGluedWords(input).replace(/\\n/g, "\u0001");
  return text
    .replace(WORD_PATTERN, (match) => matchCase(match, WORD_FIXES[match.toLowerCase()]))
    .replace(ELISION_PATTERN, (_match, letters: string) => `${letters}'`)
    .replace(/(?<![\p{L}\p{N}_])des (que|lors|maintenant)(?![\p{L}\p{N}_])/gu, "dès $1")
    .replace(/\bau-dela\b/gi, (m) => (m[0] === "A" ? "Au-delà" : "au-delà"))
    .replace(
      /(?<![\p{L}\p{N}_])([Aa]) (la|l'|votre|vos|notre|nos|tout|toute|toutes|tous|partir|venir|propos|completer|compléter|Paris|Poissy|Carrières|chaque|domicile|distance|midi)(?![\p{L}\p{N}_])/gu,
      (_m, a: string, next: string) => `${a === "A" ? "À" : "à"} ${next}`,
    )
    .replace(/(?<![\p{L}\p{N}_])([Aa]) (l'[\p{L}])/gu, (_m, a: string, next: string) => `${a === "A" ? "À" : "à"} ${next}`)
    .replace(/(?<![\p{L}\p{N}_])a ete(?![\p{L}\p{N}_])/gu, "a été")
    .replace(/(?<![\p{L}\p{N}_])ete(?![\p{L}\p{N}_])/gu, "été")
    .replace(/(?<=\d) a (?=\d)/g, " à ")
    .replace(/(?<=\dh\d*) a (?=\d)/g, " à ")
    .replace(
      /(?<![\p{L}\p{N}_])([Aa]) (mobiliser|suivre|prendre|faire|mes|ces|cette)(?![\p{L}\p{N}_])/gu,
      (_m, a: string, next: string) => `${a === "A" ? "À" : "à"} ${next}`,
    )
    .replace(/\u0001/g, "\\n");
}

/** Mots français qui se terminent légitimement par « à » (ne jamais les séparer). */
const WORDS_ENDING_IN_A_GRAVE = new Set(["déjà", "voilà", "delà", "deçà", "holà", "celà", "là", "çà"]);

const GLUED_UNIT = "mois|jours?|s[ée]ances?|semaines?|heures?|minutes?|ans?|ann[ée]es?|cr[ée]dits?";

/**
 * Sépare les mots collés à la préposition « à » : « moisà partir » → « mois à partir »,
 * « jouràl'achat » → « jour à l'achat ». Les mots qui finissent légitimement par « à »
 * (déjà, voilà…) ne sont pas touchés.
 */
export function fixGluedWords(input: string): string {
  return (
    input
      // unité + « à » + article élidé/contracté collé : « jouràl » → « jour à l »
      .replace(
        new RegExp(`(?<![\\p{L}\\p{N}_])(${GLUED_UNIT})([àÀ])(l['’]|la(?![\\p{L}])|le(?![\\p{L}])|les(?![\\p{L}])|l(?![\\p{L}]))`, "giu"),
        (_m, unit: string, a: string, next: string) => `${unit} ${a} ${next}`,
      )
      // unité + « à » suivie d'un espace, d'une ponctuation ou de la fin du texte : « moisà partir »
      .replace(
        new RegExp(`(?<![\\p{L}\\p{N}_])(${GLUED_UNIT})([àÀ])(?![\\p{L}])`, "giu"),
        (_m, unit: string, a: string) => `${unit} ${a}`,
      )
      // autre mot en minuscules collé à « à » et suivi d'un espace : « carteà partir »
      .replace(/(?<![\p{L}\p{N}_-])(\p{Ll}{3,})à(?=\s)/gu, (match, word: string) =>
        WORDS_ENDING_IN_A_GRAVE.has(`${word}à`.toLowerCase()) ? match : `${word} à`,
      )
  );
}