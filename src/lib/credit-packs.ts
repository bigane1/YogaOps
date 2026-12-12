import { CreditEligibility } from "@/generated/prisma/enums";
import { packValidityLabel } from "@/lib/credits";
import { fixGluedWords } from "@/lib/french-spelling";
import { prisma } from "@/lib/prisma";

export type PackCategory = "collectif" | "individuel";

/** Phrases d'information affichées au-dessus de chaque catégorie de cartes. */
export const PACK_CATEGORY_TITLES: Record<PackCategory, string> = {
  collectif: "Cartes collectives",
  individuel: "Cartes individuelles",
};

export const PACK_CATEGORY_INFO: Record<PackCategory, string> = {
  collectif: "Les cartes collectives sont valables sur tous les cours collectifs (mardi et vendredi).",
  individuel:
    "Les cartes individuelles sont valables uniquement pour les cours individuels. Les créneaux se fixent par WhatsApp.",
};

/** Catégorie d'une carte (null = carte « autre » : découverte, mixte…). */
export function packCategory(eligibility: CreditEligibility | string): PackCategory | null {
  if (eligibility === CreditEligibility.collectif || eligibility === "collectif") return "collectif";
  if (eligibility === CreditEligibility.individuel || eligibility === "individuel") return "individuel";
  return null;
}

/** Catégorie « automatique » d'une carte d'après son nombre de séances (catalogue officiel). */
export const CATEGORY_BY_CREDIT_COUNT: Record<number, PackCategory> = {
  4: "collectif",
  8: "collectif",
  16: "collectif",
  3: "individuel",
  5: "individuel",
};

type PackLike = { name: string; description: string };

/** Textes de carte débarrassés des mots collés (« moisà » → « mois à »), à l'affichage. */
export function cleanPackText<T extends PackLike>(pack: T): T {
  return { ...pack, name: fixGluedWords(pack.name), description: fixGluedWords(pack.description) };
}

/** Cartes en vente (actives, non techniques), triées par nombre de séances. */
export async function getSellablePacks() {
  const packs = await prisma.creditPack.findMany({
    where: { isActive: true, isSystem: false },
    orderBy: [{ creditCount: "asc" }, { priceEur: "asc" }],
  });
  return packs.map(cleanPack);
}

function cleanPack<T extends PackLike>(pack: T): T {
  return cleanPackText(pack);
}

export function splitPacksByCategory<T extends { eligibility: string }>(packs: T[]) {
  return {
    collectif: packs.filter((pack) => packCategory(pack.eligibility) === "collectif"),
    individuel: packs.filter((pack) => packCategory(pack.eligibility) === "individuel"),
    other: packs.filter((pack) => packCategory(pack.eligibility) === null),
  };
}

export { packValidityLabel };
