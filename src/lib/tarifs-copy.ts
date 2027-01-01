import { prisma } from "@/lib/prisma";
import { ensureLandingContentTable } from "@/lib/landing-content";

export type TarifsCopy = {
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

/** Textes actuellement publiés sur /tarifs. Un champ vide reprend cette valeur. */
export const defaultTarifsCopy: TarifsCopy = {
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
  packsNote:
    "Les cartes de cours collectifs sont valables sur tous les cours collectifs (mardi et vendredi). Les cartes de cours individuels sont valables uniquement pour les cours individuels.",
  buyPackLabel: "Acheter une carte",
  emptyPacks: "Aucune carte disponible pour le moment.",
  paymentTitle: "Paiement",
  paymentText:
    "Le paiement se fait en ligne par carte bancaire (Stripe), au moment de la réservation d'une séance ou de l'achat d'une carte de crédits.",
  paymentVat:
    "Prix en euros TTC. TVA non applicable, article 293 B du CGI. Voir les [CGV](/cgv) pour le détail.",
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
    "Si YogaOps annule un cours, votre séance est recréditée ou reportée à une autre date, ou remboursée en totalité si aucun report ne convient.",
  withdrawalTitle: "Rétractation",
  withdrawalIntro:
    "Vous pouvez vous rétracter d'un achat de carte de crédits dans les {withdrawalDays}jours qui suivent l'achat, sans avoir à vous justifier.",
  withdrawalUsed:
    "Lors de l'achat, vous demandez à pouvoir utiliser vos crédits dès maintenant : si vous vous rétractez, les séances déjà utilisées restent dues. Elles sont déduites du remboursement, au prorata du prix de la carte (prix de la carte ÷ nombre de crédits × crédits utilisés). Le reste est remboursé en totalité, sans retenue de frais, par le moyen de paiement utilisé pour l'achat.",
  withdrawalUnit:
    "Une séance à l'unité est réservée pour une date précise : les conditions d'annulation ci-dessus s'appliquent.",
  withdrawalContact: "Pour vous rétracter, contactez-moi par e-mail à [{email}](mailto:{email}).",
};

export function fillTarifsTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{([a-zA-Z0-9]+)\}/g, (_, key: string) =>
    values[key] === undefined ? `{${key}}` : String(values[key]),
  );
}

export function fillTarifsCopy(copy: TarifsCopy, values: Record<string, string | number>): TarifsCopy {
  const next = { ...copy };
  for (const key of Object.keys(next) as Array<keyof TarifsCopy>) {
    next[key] = fillTarifsTemplate(next[key], values);
  }
  return next;
}

export function parseTarifsCopy(raw: string | null | undefined): TarifsCopy {
  if (!raw?.trim()) return defaultTarifsCopy;
  try {
    const saved = JSON.parse(raw) as Partial<TarifsCopy>;
    const next = { ...defaultTarifsCopy };
    for (const key of Object.keys(defaultTarifsCopy) as Array<keyof TarifsCopy>) {
      const value = saved[key];
      if (typeof value === "string" && value.trim()) next[key] = value;
    }
    return next;
  } catch {
    return defaultTarifsCopy;
  }
}

export async function getTarifsCopy(): Promise<TarifsCopy> {
  await ensureLandingContentTable();
  const rows = (await prisma.$queryRawUnsafe<Array<{ tarifsCopyJson: string | null }>>(
    "SELECT tarifsCopyJson FROM LandingContent WHERE id = 1 LIMIT 1",
  )) as Array<{ tarifsCopyJson: string | null }>;
  return parseTarifsCopy(rows?.[0]?.tarifsCopyJson);
}

export async function saveTarifsCopy(copy: TarifsCopy): Promise<void> {
  await ensureLandingContentTable();
  const next = parseTarifsCopy(JSON.stringify(copy));
  await prisma.$executeRawUnsafe(
    "UPDATE LandingContent SET tarifsCopyJson = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = 1",
    JSON.stringify(next),
  );
}
