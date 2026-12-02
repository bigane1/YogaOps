export const HOMEPAGE_SECTION_IDS = [
  "hero",
  "femmes-tech",
  "offres",
  "pourquoi",
  "benefices",
  "cta",
  "apropos",
  "temoignages",
  "contact",
] as const;

export type HomepageSectionId = (typeof HOMEPAGE_SECTION_IDS)[number];

export const HOMEPAGE_SECTION_LABELS: Record<HomepageSectionId, string> = {
  hero: "Bandeau d'accueil (hero)",
  "femmes-tech": "Femmes de la tech",
  offres: "Offres / formats",
  pourquoi: "Pourquoi YogaOps",
  benefices: "Bénéfices",
  cta: "Appel à l'action intermédiaire",
  apropos: "À propos (Basma)",
  temoignages: "Témoignages",
  contact: "Communauté et contact",
};

/** Accueil slim : hero → à propos → vision → univers social. */
export const DEFAULT_HOMEPAGE_SECTION_ORDER: HomepageSectionId[] = [
  "hero",
  "apropos",
  "pourquoi",
  "contact",
];

/** Sections affichées sur /accueil : le hero, puis la session Femmes Tech et les offres. */
export const ACCUEIL_SECTION_ORDER: HomepageSectionId[] = [
  "hero",
  "femmes-tech",
  "pourquoi",
  "benefices",
  "offres",
  "cta",
  "temoignages",
];

/** Sections affichées sur /a-propos-de-moi : uniquement la présentation (ni hero, ni pourquoi, ni contact). */
export const APROPOS_SECTION_ORDER: HomepageSectionId[] = ["apropos"];

export function resolveHomepageSectionOrder(
  raw: string[] | null | undefined,
): HomepageSectionId[] {
  const valid = new Set<string>(HOMEPAGE_SECTION_IDS);
  const ordered: HomepageSectionId[] = [];
  for (const id of raw ?? []) {
    if (valid.has(id) && !ordered.includes(id as HomepageSectionId)) {
      ordered.push(id as HomepageSectionId);
    }
  }
  for (const id of DEFAULT_HOMEPAGE_SECTION_ORDER) {
    if (!ordered.includes(id)) ordered.push(id);
  }
  return ordered;
}
